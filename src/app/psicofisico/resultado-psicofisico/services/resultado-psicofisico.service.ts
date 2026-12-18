import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { ApiResponse, PageResponse, PaginaSolicitud, TAMANIO_MAXIMO_PAGINA } from '../../shared/api-antsv.model';
import { construirParams } from '../../shared/archivos.util';
import { MAXIMO_FILAS_EXPORTACION, PSICOFISICO_API } from '../../shared/psicofisico.constants';
import { ResultadoPsicofisico, ResultadoPsicofisicoFiltro } from '../models/resultado-psicofisico.model';

/**
 * Consulta de registros de evaluados transmitidos por las EPSM.
 *
 *   GET /api/v1/resultados-psicofisicos                       psicofisico:ver
 *   GET /api/v1/resultados-psicofisicos/{id}                  psicofisico:ver
 *   GET /api/v1/resultados-psicofisicos/{id}/documento?tipo=  psicofisico:descargar
 */
@Injectable({ providedIn: 'root' })
export class ResultadoPsicofisicoService {

    constructor(private http: HttpClient) { }

    listar(filtro: ResultadoPsicofisicoFiltro, pagina: PaginaSolicitud): Observable<PageResponse<ResultadoPsicofisico>> {
        const params = construirParams({ ...filtro, ...pagina });
        return this.http
            .get<ApiResponse<PageResponse<ResultadoPsicofisico>>>(PSICOFISICO_API.resultados, { params })
            .pipe(map((r) => r.datos));
    }

    listarTodos(filtro: ResultadoPsicofisicoFiltro,
                orden: Pick<PaginaSolicitud, 'ordenarPor' | 'direccion'>): Observable<ResultadoPsicofisico[]> {
        const pedir = (pagina: number) => this.listar(filtro, { ...orden, pagina, tamanio: TAMANIO_MAXIMO_PAGINA });
        const ultimaPagina = Math.ceil(MAXIMO_FILAS_EXPORTACION / TAMANIO_MAXIMO_PAGINA) - 1;

        return pedir(0).pipe(
            expand((p) => (p.ultima || p.pagina >= ultimaPagina ? EMPTY : pedir(p.pagina + 1))),
            reduce((acumulado, p) => acumulado.concat(p.contenido), [] as ResultadoPsicofisico[]),
        );
    }

    obtener(id: number): Observable<ResultadoPsicofisico> {
        return this.http
            .get<ApiResponse<ResultadoPsicofisico>>(`${PSICOFISICO_API.resultados}/${id}`)
            .pipe(map((r) => r.datos));
    }

    /** Respuesta completa para leer Content-Disposition y X-Hash-SHA256. */
    descargarAdjunto(id: number, tipo: string): Observable<HttpResponse<Blob>> {
        return this.http.get(`${PSICOFISICO_API.resultados}/${id}/documento`, {
            params: new HttpParams().set('tipo', tipo),
            responseType: 'blob',
            observe: 'response',
        });
    }
}
