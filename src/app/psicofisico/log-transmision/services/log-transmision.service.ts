import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { ApiResponse, PageResponse, PaginaSolicitud, TAMANIO_MAXIMO_PAGINA } from '../../shared/api-antsv.model';
import { construirParams } from '../../shared/archivos.util';
import { MAXIMO_FILAS_EXPORTACION, PSICOFISICO_API } from '../../shared/psicofisico.constants';
import { LogTransmision, LogTransmisionFiltro } from '../models/log-transmision.model';

/**
 * GET /api/v1/resultados-psicofisicos/logs  (psicofisico:auditar)
 * El backend acota el resultado a la EPSM del usuario cuando corresponde.
 */
@Injectable({ providedIn: 'root' })
export class LogTransmisionService {

    constructor(private http: HttpClient) { }

    listar(filtro: LogTransmisionFiltro, pagina: PaginaSolicitud): Observable<PageResponse<LogTransmision>> {
        const params = construirParams({ ...filtro, ...pagina });
        return this.http
            .get<ApiResponse<PageResponse<LogTransmision>>>(PSICOFISICO_API.logs, { params })
            .pipe(map((r) => r.datos));
    }

    /** Recorre todas las paginas del filtro, hasta el tope de exportacion. */
    listarTodos(filtro: LogTransmisionFiltro, orden: Pick<PaginaSolicitud, 'ordenarPor' | 'direccion'>): Observable<LogTransmision[]> {
        const pedir = (pagina: number) => this.listar(filtro, { ...orden, pagina, tamanio: TAMANIO_MAXIMO_PAGINA });
        const ultimaPagina = Math.ceil(MAXIMO_FILAS_EXPORTACION / TAMANIO_MAXIMO_PAGINA) - 1;

        return pedir(0).pipe(
            expand((p) => (p.ultima || p.pagina >= ultimaPagina ? EMPTY : pedir(p.pagina + 1))),
            reduce((acumulado, p) => acumulado.concat(p.contenido), [] as LogTransmision[]),
        );
    }
}
