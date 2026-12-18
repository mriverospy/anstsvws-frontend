import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Table, TableLazyLoadEvent } from 'primeng/table';
import { Subscription } from 'rxjs';
import { AppBreadcrumbService } from 'src/app/app.breadcrumb.service';
import { mensajeDeError, paginaDesdeEventoTabla } from '../../shared/api-antsv.model';
import { aFecha, ColumnaExportacion, exportarExcel } from '../../shared/archivos.util';
import { RESULTADOS_TRANSMISION } from '../../shared/psicofisico.catalogos';
import { MAXIMO_FILAS_EXPORTACION, RUTAS_PSICOFISICO } from '../../shared/psicofisico.constants';
import { SesionPsicofisicoService } from '../../shared/sesion-psicofisico.service';
import { LogTransmision, LogTransmisionFiltro } from '../models/log-transmision.model';
import { LogTransmisionService } from '../services/log-transmision.service';

const ORDEN_POR_DEFECTO = { campo: 'fechaHora', direccion: 'DESC' as const };
const DIAS_POR_DEFECTO = 30;

/**
 * RF.OT7.6: log de cada intento de transmision (exitoso o fallido) con EPSM,
 * equipo, momento, resultado de la validacion y respuesta emitida.
 * Pensado para las verificaciones periodicas de la ANTSV; las EPSM ven solo sus intentos.
 */
@Component({
    selector: 'app-log-transmision-list',
    templateUrl: './log-transmision-list.component.html',
    styleUrls: ['../../shared/psicofisico-comun.scss', './log-transmision-list.component.scss'],
})
export class LogTransmisionListComponent implements OnInit {

    @ViewChild('tabla') tabla: Table;

    readonly opcionesResultado = [{ label: 'Todas', value: null }, ...RESULTADOS_TRANSMISION];
    readonly hoy = new Date();

    filtrosForm: FormGroup;
    registros: LogTransmision[] = [];
    totalRegistros = 0;
    filasPorPagina = 20;
    cargando = false;
    exportando = false;

    /** Filtro confirmado con "Buscar": el que se envia al paginar. */
    private filtroAplicado: LogTransmisionFiltro = {};
    private ultimoEvento: TableLazyLoadEvent = { first: 0, rows: 20 };
    private peticion?: Subscription;

    seleccionado: LogTransmision | null = null;
    mostrarDetalle = false;
    resultadoAbierto: number | null = null;
    mostrarResultado = false;

    constructor(
        private breadcrumb: AppBreadcrumbService,
        private fb: FormBuilder,
        private service: LogTransmisionService,
        private mensajes: MessageService,
        public sesion: SesionPsicofisicoService,
    ) {
        this.breadcrumb.setItems([
            { label: 'Aptitud psicofísica' },
            { label: 'Log de transmisiones', routerLink: [RUTAS_PSICOFISICO.logTransmisiones] },
        ]);

        this.filtrosForm = this.fb.group({
            codigoEpsm: [null],
            codigoEquipoRnme: [null],
            exito: [null],
            fechaDesde: [null],
            fechaHasta: [null],
        });
    }

    ngOnInit(): void {
        this.filtrosForm.patchValue(this.rangoPorDefecto());
        this.filtroAplicado = this.leerFiltro();
    }

    get epsmPropia(): string | null {
        return this.sesion.codigoEpsm;
    }

    // ------------------------------------------------------------------
    // Busqueda
    // ------------------------------------------------------------------

    cargar(evento?: TableLazyLoadEvent): void {
        if (evento) {
            this.ultimoEvento = { ...evento };
        }
        const pagina = paginaDesdeEventoTabla(this.ultimoEvento, ORDEN_POR_DEFECTO);

        this.peticion?.unsubscribe();
        this.cargando = true;
        this.peticion = this.service.listar(this.filtroAplicado, pagina).subscribe({
            next: (respuesta) => {
                this.registros = respuesta.contenido;
                this.totalRegistros = respuesta.totalElementos;
                this.cargando = false;
            },
            error: (err) => {
                this.registros = [];
                this.totalRegistros = 0;
                this.cargando = false;
                this.avisar('error', mensajeDeError(err, 'No se pudo consultar el log'));
            },
        });
    }

    buscar(): void {
        if (!this.rangoValido()) {
            return;
        }
        this.filtroAplicado = this.leerFiltro();
        this.irAPrimeraPagina();
    }

    limpiar(): void {
        this.filtrosForm.reset({ exito: null, ...this.rangoPorDefecto() });
        this.buscar();
    }

    /** Atajo desde las tarjetas: filtra solo fallidas o solo exitosas. */
    filtrarPorResultado(valor: 'true' | 'false' | null): void {
        this.filtrosForm.patchValue({ exito: valor });
        this.buscar();
    }

    // ------------------------------------------------------------------
    // Detalle
    // ------------------------------------------------------------------

    verDetalle(registro: LogTransmision): void {
        this.seleccionado = registro;
        this.mostrarDetalle = true;
    }

    verResultado(resultadoId: number): void {
        this.resultadoAbierto = resultadoId;
        this.mostrarResultado = true;
    }

    // ------------------------------------------------------------------
    // Exportacion
    // ------------------------------------------------------------------

    exportar(): void {
        if (!this.totalRegistros) {
            this.avisar('warn', 'No hay registros para exportar');
            return;
        }
        const pagina = paginaDesdeEventoTabla(this.ultimoEvento, ORDEN_POR_DEFECTO);
        this.exportando = true;

        this.service.listarTodos(this.filtroAplicado, { ordenarPor: pagina.ordenarPor, direccion: pagina.direccion })
            .subscribe({
                next: (filas) => {
                    this.exportando = false;
                    exportarExcel('log_transmisiones_psicofisicas', 'Log de transmisiones', this.columnasExcel(), filas);
                    if (this.totalRegistros > MAXIMO_FILAS_EXPORTACION) {
                        this.avisar('warn', `Se exportaron los primeros ${MAXIMO_FILAS_EXPORTACION} registros. Acote el rango de fechas para obtener el resto.`);
                    }
                },
                error: (err) => {
                    this.exportando = false;
                    this.avisar('error', mensajeDeError(err, 'No se pudo exportar'));
                },
            });
    }

    // ------------------------------------------------------------------

    private leerFiltro(): LogTransmisionFiltro {
        const v = this.filtrosForm.getRawValue();
        return {
            codigoEpsm: this.sesion.estaAcotadoAEpsm ? null : v.codigoEpsm,
            codigoEquipoRnme: v.codigoEquipoRnme,
            exito: v.exito,
            fechaDesde: v.fechaDesde,
            fechaHasta: v.fechaHasta,
        };
    }

    private rangoValido(): boolean {
        const { fechaDesde, fechaHasta } = this.filtrosForm.value;
        if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
            this.avisar('warn', 'La fecha "desde" no puede ser posterior a la fecha "hasta"');
            return false;
        }
        return true;
    }

    private rangoPorDefecto(): { fechaDesde: Date; fechaHasta: Date } {
        const desde = new Date();
        desde.setHours(0, 0, 0, 0);
        desde.setDate(desde.getDate() - DIAS_POR_DEFECTO);
        return { fechaDesde: desde, fechaHasta: new Date() };
    }

    private irAPrimeraPagina(): void {
        this.ultimoEvento = { ...this.ultimoEvento, first: 0 };
        if (this.tabla) {
            this.tabla.first = 0;
        }
        this.cargar();
    }

    private columnasExcel(): ColumnaExportacion<LogTransmision>[] {
        return [
            { titulo: 'ID', valor: (r) => r.id, ancho: 8 },
            { titulo: 'Fecha y hora', valor: (r) => aFecha(r.fechaHora), ancho: 20 },
            { titulo: 'EPSM', valor: (r) => r.codigoEpsm, ancho: 14 },
            { titulo: 'Equipo (RNME)', valor: (r) => r.codigoEquipoRnme, ancho: 18 },
            { titulo: 'Código de examen', valor: (r) => r.codigoExamen, ancho: 24 },
            { titulo: 'Resultado de la validación', valor: (r) => (r.exito ? 'Exitosa' : 'Fallida'), ancho: 14 },
            { titulo: 'Estado HTTP', valor: (r) => r.estadoHttp, ancho: 10 },
            { titulo: 'Código de error', valor: (r) => r.codigoError, ancho: 14 },
            { titulo: 'Respuesta emitida', valor: (r) => r.mensaje, ancho: 60 },
            { titulo: 'Usuario', valor: (r) => r.usuario, ancho: 18 },
            { titulo: 'IP de origen', valor: (r) => r.ipOrigen, ancho: 16 },
            { titulo: 'Registro generado', valor: (r) => r.resultadoId, ancho: 12 },
            { titulo: 'Duración (ms)', valor: (r) => r.duracionMs, ancho: 12 },
            { titulo: 'Tamaño (bytes)', valor: (r) => r.tamanioPayloadBytes, ancho: 14 },
            { titulo: 'Hash del payload', valor: (r) => r.hashPayload, ancho: 66 },
        ];
    }

    private avisar(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
        const summary = severity === 'error' ? 'Error' : severity === 'warn' ? 'Atención' : 'Información';
        this.mensajes.add({ key: 'psf', severity, summary, detail, life: 5000 });
    }
}
