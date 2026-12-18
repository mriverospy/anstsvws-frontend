import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Table, TableLazyLoadEvent } from 'primeng/table';
import { Subscription } from 'rxjs';
import { AppBreadcrumbService } from 'src/app/app.breadcrumb.service';
import { mensajeDeError, paginaDesdeEventoTabla } from '../../shared/api-antsv.model';
import { aFecha, ColumnaExportacion, exportarExcel, guardarBlob, nombreDeArchivo } from '../../shared/archivos.util';
import {
    ESTADOS_PROCESAMIENTO, RESULTADOS_FINALES, TESTS_PSICOFISICOS, TestEvaluado,
    detalleTests, etiquetaDe, testsDelResultado,
} from '../../shared/psicofisico.catalogos';
import { MAXIMO_FILAS_EXPORTACION, RUTAS_PSICOFISICO } from '../../shared/psicofisico.constants';
import { SesionPsicofisicoService } from '../../shared/sesion-psicofisico.service';
import { ResultadoPsicofisico, ResultadoPsicofisicoFiltro } from '../models/resultado-psicofisico.model';
import { ResultadoPsicofisicoService } from '../services/resultado-psicofisico.service';

const ORDEN_POR_DEFECTO = { campo: 'fechaHoraExamen', direccion: 'DESC' as const };

/** Campos que viven en el panel "Mas filtros"; sirven para contar los activos. */
const FILTROS_AVANZADOS = [
    'codigoEquipoRnme', 'estadoProcesamiento', 'codigoCategoriaLicencia', 'codigoDepartamento', 'codigoDistrito',
] as const;

/**
 * Consulta de los registros de evaluados almacenados a partir de las transmisiones.
 * Funcionarios de la ANTSV ven todas las EPSM; el personal de una EPSM, solo la suya.
 */
@Component({
    selector: 'app-resultado-psicofisico-list',
    templateUrl: './resultado-psicofisico-list.component.html',
    styleUrls: ['../../shared/psicofisico-comun.scss', './resultado-psicofisico-list.component.scss'],
})
export class ResultadoPsicofisicoListComponent implements OnInit {

    @ViewChild('tabla') tabla: Table;

    readonly opcionesResultado = RESULTADOS_FINALES;
    readonly opcionesEstado = ESTADOS_PROCESAMIENTO;
    readonly hoy = new Date();

    filtrosForm: FormGroup;
    mostrarAvanzados = false;

    registros: ResultadoPsicofisico[] = [];
    /** Tests y tooltip ya resueltos por fila: evita recalcularlos en cada ciclo de deteccion. */
    testsPorFila: Record<number, TestEvaluado[]> = {};
    tooltipTests: Record<number, string> = {};
    totalRegistros = 0;
    filasPorPagina = 20;
    cargando = false;
    exportando = false;
    descargandoId: number | null = null;

    resultadoAbierto: number | null = null;
    mostrarResultado = false;

    private filtroAplicado: ResultadoPsicofisicoFiltro = {};
    private ultimoEvento: TableLazyLoadEvent = { first: 0, rows: 20 };
    private peticion?: Subscription;

    constructor(
        private breadcrumb: AppBreadcrumbService,
        private fb: FormBuilder,
        private service: ResultadoPsicofisicoService,
        private mensajes: MessageService,
        public sesion: SesionPsicofisicoService,
    ) {
        this.breadcrumb.setItems([
            { label: 'Aptitud psicofísica' },
            { label: 'Consulta de evaluados', routerLink: [RUTAS_PSICOFISICO.resultados] },
        ]);

        this.filtrosForm = this.fb.group({
            evaluadoNroDocumento: [null],
            evaluadoNombre: [null],
            codigoExamen: [null],
            codigoEpsm: [null],
            resultadoFinal: [null],
            fechaDesde: [null],
            fechaHasta: [null],
            codigoEquipoRnme: [null],
            estadoProcesamiento: [null],
            codigoCategoriaLicencia: [null],
            codigoDepartamento: [null],
            codigoDistrito: [null],
        });
    }

    ngOnInit(): void {
        this.filtroAplicado = this.leerFiltro();
    }

    get epsmPropia(): string | null {
        return this.sesion.codigoEpsm;
    }

    get cantidadAvanzados(): number {
        const v = this.filtrosForm.value;
        return FILTROS_AVANZADOS.filter((c) => v[c] !== null && v[c] !== undefined && String(v[c]).trim() !== '').length;
    }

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
                this.resolverTests(respuesta.contenido);
                this.totalRegistros = respuesta.totalElementos;
                this.cargando = false;
            },
            error: (err) => {
                this.registros = [];
                this.resolverTests([]);
                this.totalRegistros = 0;
                this.cargando = false;
                this.avisar('error', mensajeDeError(err, 'No se pudo consultar los registros'));
            },
        });
    }

    buscar(): void {
        const { fechaDesde, fechaHasta } = this.filtrosForm.value;
        if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
            this.avisar('warn', 'La fecha "desde" no puede ser posterior a la fecha "hasta"');
            return;
        }
        this.filtroAplicado = this.leerFiltro();
        this.ultimoEvento = { ...this.ultimoEvento, first: 0 };
        if (this.tabla) {
            this.tabla.first = 0;
        }
        this.cargar();
    }

    limpiar(): void {
        this.filtrosForm.reset();
        this.buscar();
    }

    ver(registro: ResultadoPsicofisico): void {
        this.resultadoAbierto = registro.id;
        this.mostrarResultado = true;
    }

    tieneAdjunto(registro: ResultadoPsicofisico, tipo: string): boolean {
        return !!registro.adjuntos?.some((a) => a.tipo === tipo);
    }

    descargarPdf(registro: ResultadoPsicofisico): void {
        const pdf = registro.adjuntos?.find((a) => a.tipo === 'PDF_RESULTADO');
        if (!pdf) {
            return;
        }
        this.descargandoId = registro.id;
        this.service.descargarAdjunto(registro.id, pdf.tipo).subscribe({
            next: (respuesta) => {
                this.descargandoId = null;
                guardarBlob(respuesta.body as Blob, nombreDeArchivo(respuesta, pdf.nombreArchivo));
            },
            error: (err) => {
                this.descargandoId = null;
                this.avisar('error', mensajeDeError(err, 'No se pudo descargar el PDF'));
            },
        });
    }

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
                    exportarExcel('evaluados_aptitud_psicofisica', 'Evaluados', this.columnasExcel(), filas);
                    if (this.totalRegistros > MAXIMO_FILAS_EXPORTACION) {
                        this.avisar('warn', `Se exportaron los primeros ${MAXIMO_FILAS_EXPORTACION} registros. Acote los filtros para obtener el resto.`);
                    }
                },
                error: (err) => {
                    this.exportando = false;
                    this.avisar('error', mensajeDeError(err, 'No se pudo exportar'));
                },
            });
    }

    // ------------------------------------------------------------------

    private resolverTests(filas: ResultadoPsicofisico[]): void {
        this.testsPorFila = {};
        this.tooltipTests = {};
        filas.forEach((fila) => {
            this.testsPorFila[fila.id] = testsDelResultado(fila);
            this.tooltipTests[fila.id] = detalleTests(fila);
        });
    }

    private leerFiltro(): ResultadoPsicofisicoFiltro {
        const v = this.filtrosForm.getRawValue();
        return {
            ...v,
            codigoEpsm: this.sesion.estaAcotadoAEpsm ? null : v.codigoEpsm,
        };
    }

    private columnasExcel(): ColumnaExportacion<ResultadoPsicofisico>[] {
        return [
            { titulo: 'Nº registro', valor: (r) => r.id, ancho: 10 },
            { titulo: 'Fecha y hora del examen', valor: (r) => aFecha(r.fechaHoraExamen), ancho: 20 },
            { titulo: 'Código de examen', valor: (r) => r.codigoExamen, ancho: 24 },
            { titulo: 'Tipo doc.', valor: (r) => r.evaluadoTipoDocumento, ancho: 8 },
            { titulo: 'Nº documento', valor: (r) => r.evaluadoNroDocumento, ancho: 14 },
            { titulo: 'Evaluado', valor: (r) => r.evaluadoNombreCompleto, ancho: 34 },
            { titulo: 'Sexo', valor: (r) => etiquetaDe('sexo', r.evaluadoSexo), ancho: 12 },
            { titulo: 'Fecha de nacimiento', valor: (r) => r.evaluadoFechaNacimiento, ancho: 14 },
            { titulo: 'Nacionalidad', valor: (r) => r.evaluadoNacionalidad, ancho: 14 },
            { titulo: 'Cód. departamento (domicilio)', valor: (r) => r.codigoDepartamento, ancho: 12 },
            { titulo: 'Departamento (domicilio)', valor: (r) => r.nombreDepartamento, ancho: 22 },
            { titulo: 'Cód. distrito (domicilio)', valor: (r) => r.codigoDistrito, ancho: 12 },
            { titulo: 'Distrito (domicilio)', valor: (r) => r.nombreDistrito, ancho: 24 },
            { titulo: 'Categoría', valor: (r) => r.codigoCategoriaLicencia, ancho: 10 },
            { titulo: 'Resultado', valor: (r) => r.resultadoDescripcion || etiquetaDe('resultado', r.resultadoFinal), ancho: 22 },
            { titulo: 'Restricciones', valor: (r) => r.restricciones, ancho: 40 },
            { titulo: 'Observaciones', valor: (r) => r.observaciones, ancho: 40 },
            ...TESTS_PSICOFISICOS.map((t) => ({
                titulo: t.label,
                valor: (r: ResultadoPsicofisico) => (r[t.campo] ? etiquetaDe('resultadoTest', r[t.campo]) : null),
                ancho: 20,
            })),
            { titulo: 'EPSM', valor: (r) => r.codigoEpsm, ancho: 14 },
            { titulo: 'Empresa evaluadora', valor: (r) => r.codigoEmpresaEvaluadora, ancho: 14 },
            { titulo: 'Equipo (RNME)', valor: (r) => r.codigoEquipoRnme, ancho: 18 },
            { titulo: 'Nº de serie', valor: (r) => r.numeroSerieEquipo, ancho: 18 },
            { titulo: 'Cód. departamento del equipo', valor: (r) => r.codigoDepartamentoEquipo, ancho: 12 },
            { titulo: 'Departamento del equipo', valor: (r) => r.nombreDepartamentoEquipo, ancho: 22 },
            { titulo: 'Cód. distrito del equipo', valor: (r) => r.codigoDistritoEquipo, ancho: 12 },
            { titulo: 'Distrito del equipo', valor: (r) => r.nombreDistritoEquipo, ancho: 24 },
            { titulo: 'Evaluador', valor: (r) => r.evaluadorNombreCompleto, ancho: 28 },
            { titulo: 'Médico', valor: (r) => r.medicoNombreCompleto, ancho: 28 },
            { titulo: 'Registro profesional', valor: (r) => r.medicoRegistroProfesional, ancho: 14 },
            { titulo: 'Estado de procesamiento', valor: (r) => etiquetaDe('estadoProcesamiento', r.estadoProcesamiento), ancho: 14 },
            { titulo: 'Recibido', valor: (r) => aFecha(r.fechaHoraRecepcion), ancho: 20 },
            { titulo: 'Documentos', valor: (r) => (r.adjuntos || []).map((a) => etiquetaDe('adjunto', a.tipo)).join(', '), ancho: 40 },
        ];
    }

    private avisar(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
        const summary = severity === 'error' ? 'Error' : severity === 'warn' ? 'Atención' : 'Información';
        this.mensajes.add({ key: 'psf', severity, summary, detail, life: 5000 });
    }
}
