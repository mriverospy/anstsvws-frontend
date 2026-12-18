import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { Subscription, catchError, forkJoin, map, of } from 'rxjs';
import { mensajeDeError } from '../../shared/api-antsv.model';
import { guardarBlob, nombreDeArchivo } from '../../shared/archivos.util';
import { ResumenTests, TestEvaluado, resumirTests, testsDelResultado } from '../../shared/psicofisico.catalogos';
import { SesionPsicofisicoService } from '../../shared/sesion-psicofisico.service';
import { AdjuntoDisponible, ResultadoPsicofisico } from '../models/resultado-psicofisico.model';
import { ResultadoPsicofisicoService } from '../services/resultado-psicofisico.service';

type EstadoIntegridad = 'verificando' | 'ok' | 'alterado' | 'no-disponible';

const SIN_TESTS: ResumenTests = {
    total: 0, informados: 0, aptos: 0, restringidos: 0, noAptos: 0, faltanObligatorios: [],
};

/**
 * Detalle completo de un registro de evaluado: datos transmitidos, recepcion,
 * adjuntos (vista previa de fotografia y firmas, visor y descarga del PDF) y
 * verificacion de integridad contra el SHA-256 almacenado.
 *
 *   <app-resultado-psicofisico-detalle [resultadoId]="id" [(visible)]="mostrar">
 */
@Component({
    selector: 'app-resultado-psicofisico-detalle',
    templateUrl: './resultado-psicofisico-detalle.component.html',
    styleUrls: ['../../shared/psicofisico-comun.scss', './resultado-psicofisico-detalle.component.scss'],
})
export class ResultadoPsicofisicoDetalleComponent implements OnChanges, OnDestroy {

    @Input() resultadoId: number | null = null;
    @Input() visible = false;
    @Output() visibleChange = new EventEmitter<boolean>();

    resultado: ResultadoPsicofisico | null = null;
    cargando = false;
    error: string | null = null;

    /** Los ocho tests del registro, ya resueltos a etiqueta + severidad. */
    tests: TestEvaluado[] = [];
    resumenTests: ResumenTests = SIN_TESTS;

    /** Vista previa de imagenes por tipo de adjunto (object URLs). */
    imagenes: Record<string, string> = {};
    descargando: Record<string, boolean> = {};
    integridad: Record<string, EstadoIntegridad> = {};

    mostrarPdf = false;
    pdfUrl: SafeResourceUrl | null = null;
    pdfTitulo = '';

    private urlsCreadas: string[] = [];
    private suscripcion?: Subscription;

    constructor(
        private service: ResultadoPsicofisicoService,
        private sesion: SesionPsicofisicoService,
        private mensajes: MessageService,
        private sanitizer: DomSanitizer,
    ) { }

    get puedeDescargar(): boolean {
        return this.sesion.puedeDescargar;
    }

    /** crypto.subtle solo existe en contextos seguros (https o localhost). */
    get puedeVerificarIntegridad(): boolean {
        return this.puedeDescargar && !!globalThis.crypto?.subtle;
    }

    get mapaUrl(): string | null {
        const r = this.resultado;
        if (r?.latitud === null || r?.latitud === undefined || r?.longitud === null || r?.longitud === undefined) {
            return null;
        }
        return `https://www.openstreetmap.org/?mlat=${r.latitud}&mlon=${r.longitud}#map=17/${r.latitud}/${r.longitud}`;
    }

    ngOnChanges(cambios: SimpleChanges): void {
        if ((cambios['visible'] || cambios['resultadoId']) && this.visible && this.resultadoId) {
            if (this.resultado?.id !== this.resultadoId) {
                this.cargar(this.resultadoId);
            }
        }
    }

    ngOnDestroy(): void {
        this.suscripcion?.unsubscribe();
        this.liberarArchivos();
    }

    cerrar(): void {
        this.visible = false;
        this.visibleChange.emit(false);
        this.cerrarPdf();
    }

    adjunto(tipo: string): AdjuntoDisponible | undefined {
        return this.resultado?.adjuntos?.find((a) => a.tipo === tipo);
    }

    esImagen(adjunto: AdjuntoDisponible): boolean {
        return (adjunto?.tipoMime || '').toLowerCase().startsWith('image/');
    }

    esPdf(adjunto: AdjuntoDisponible): boolean {
        return (adjunto?.tipoMime || '').toLowerCase() === 'application/pdf';
    }

    descargar(adjunto: AdjuntoDisponible): void {
        if (!this.resultado) {
            return;
        }
        this.descargando[adjunto.tipo] = true;
        this.service.descargarAdjunto(this.resultado.id, adjunto.tipo).subscribe({
            next: (respuesta) => {
                this.descargando[adjunto.tipo] = false;
                guardarBlob(respuesta.body as Blob, nombreDeArchivo(respuesta, adjunto.nombreArchivo));
            },
            error: (err) => {
                this.descargando[adjunto.tipo] = false;
                this.avisarError(err, 'No se pudo descargar el archivo');
            },
        });
    }

    verPdf(adjunto: AdjuntoDisponible): void {
        if (!this.resultado) {
            return;
        }
        this.descargando[adjunto.tipo] = true;
        this.service.descargarAdjunto(this.resultado.id, adjunto.tipo).subscribe({
            next: (respuesta) => {
                this.descargando[adjunto.tipo] = false;
                const pdf = new Blob([respuesta.body as Blob], { type: 'application/pdf' });
                const url = this.registrarUrl(URL.createObjectURL(pdf));
                this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
                this.pdfTitulo = adjunto.nombreArchivo;
                this.mostrarPdf = true;
            },
            error: (err) => {
                this.descargando[adjunto.tipo] = false;
                this.avisarError(err, 'No se pudo abrir el PDF');
            },
        });
    }

    cerrarPdf(): void {
        this.mostrarPdf = false;
        this.pdfUrl = null;
    }

    /** Descarga el archivo, calcula su SHA-256 y lo compara con el almacenado. */
    verificarIntegridad(adjunto: AdjuntoDisponible): void {
        if (!this.resultado || !adjunto.hashSha256) {
            this.integridad[adjunto.tipo] = 'no-disponible';
            return;
        }
        this.integridad[adjunto.tipo] = 'verificando';
        this.service.descargarAdjunto(this.resultado.id, adjunto.tipo).subscribe({
            next: async (respuesta) => {
                try {
                    const bytes = await (respuesta.body as Blob).arrayBuffer();
                    const digest = await crypto.subtle.digest('SHA-256', bytes);
                    const calculado = Array.from(new Uint8Array(digest))
                        .map((b) => b.toString(16).padStart(2, '0'))
                        .join('');
                    this.integridad[adjunto.tipo] =
                        calculado.toLowerCase() === adjunto.hashSha256.toLowerCase() ? 'ok' : 'alterado';
                } catch {
                    this.integridad[adjunto.tipo] = 'no-disponible';
                }
            },
            error: (err) => {
                this.integridad[adjunto.tipo] = 'no-disponible';
                this.avisarError(err, 'No se pudo verificar el archivo');
            },
        });
    }

    // ------------------------------------------------------------------

    private cargar(id: number): void {
        this.suscripcion?.unsubscribe();
        this.liberarArchivos();
        this.resultado = null;
        this.error = null;
        this.integridad = {};
        this.tests = [];
        this.resumenTests = SIN_TESTS;
        this.cargando = true;

        this.suscripcion = this.service.obtener(id).subscribe({
            next: (resultado) => {
                this.resultado = resultado;
                this.tests = testsDelResultado(resultado);
                this.resumenTests = resumirTests(this.tests);
                this.cargando = false;
                this.cargarImagenes(resultado);
            },
            error: (err) => {
                this.cargando = false;
                this.error = mensajeDeError(err, 'No se pudo obtener el registro');
            },
        });
    }

    /** Fotografia y firmas se muestran en linea; requieren psicofisico:descargar. */
    private cargarImagenes(resultado: ResultadoPsicofisico): void {
        if (!this.puedeDescargar) {
            return;
        }
        const imagenes = (resultado.adjuntos || []).filter((a) => this.esImagen(a));
        if (!imagenes.length) {
            return;
        }

        forkJoin(imagenes.map((a) =>
            this.service.descargarAdjunto(resultado.id, a.tipo).pipe(
                map((respuesta) => ({ tipo: a.tipo, blob: respuesta.body as Blob })),
                catchError(() => of({ tipo: a.tipo, blob: null as Blob | null })),
            )
        )).subscribe((archivos) => {
            if (this.resultado?.id !== resultado.id) {
                return;
            }
            archivos
                .filter((archivo) => archivo.blob)
                .forEach((archivo) => {
                    this.imagenes[archivo.tipo] = this.registrarUrl(URL.createObjectURL(archivo.blob as Blob));
                });
        });
    }

    private registrarUrl(url: string): string {
        this.urlsCreadas.push(url);
        return url;
    }

    private liberarArchivos(): void {
        this.urlsCreadas.forEach((url) => URL.revokeObjectURL(url));
        this.urlsCreadas = [];
        this.imagenes = {};
        this.descargando = {};
        this.pdfUrl = null;
    }

    private avisarError(err: unknown, porDefecto: string): void {
        this.mensajes.add({ key: 'psf', severity: 'error', summary: 'Error', detail: mensajeDeError(err, porDefecto) });
    }
}
