import { HttpErrorResponse } from '@angular/common/http';

/**
 * Contratos de la API de antsv-webservices.
 * Difieren del MessageResponse del template: la API envuelve todo en ApiResponse<T>
 * y pagina con PageResponse<T> (base 0).
 */
export interface ApiResponse<T> {
    exito: boolean;
    mensaje?: string;
    datos: T;
    timestamp?: string;
}

export interface PageResponse<T> {
    contenido: T[];
    pagina: number;
    tamanio: number;
    totalElementos: number;
    totalPaginas: number;
    primera: boolean;
    ultima: boolean;
}

export interface ErrorResponse {
    estado: number;
    error?: string;
    codigo?: string;
    mensaje?: string;
    ruta?: string;
    detalles?: { campo: string; mensaje: string; valorRechazado?: unknown }[];
}

/** Parametros de FiltroBaseRequest. */
export interface PaginaSolicitud {
    pagina: number;
    tamanio: number;
    ordenarPor?: string;
    direccion?: 'ASC' | 'DESC';
}

/** El backend rechaza tamanios mayores a 100 (@Max en FiltroBaseRequest). */
export const TAMANIO_MAXIMO_PAGINA = 100;

/**
 * Traduce el evento lazy de p-table a los parametros del backend.
 * Si el usuario no eligio orden se usa el indicado por defecto.
 */
export function paginaDesdeEventoTabla(
    evento: { first?: number; rows?: number; sortField?: string | string[]; sortOrder?: number },
    ordenPorDefecto: { campo: string; direccion: 'ASC' | 'DESC' }
): PaginaSolicitud {
    const tamanio = Math.min(evento?.rows || 10, TAMANIO_MAXIMO_PAGINA);
    const campo = Array.isArray(evento?.sortField) ? evento.sortField[0] : evento?.sortField;
    return {
        pagina: Math.floor((evento?.first || 0) / tamanio),
        tamanio,
        ordenarPor: campo || ordenPorDefecto.campo,
        direccion: campo ? (evento.sortOrder === 1 ? 'ASC' : 'DESC') : ordenPorDefecto.direccion,
    };
}

/** Mensaje legible a partir de un error HTTP con cuerpo ErrorResponse. */
export function mensajeDeError(error: unknown, porDefecto = 'No fue posible completar la operación'): string {
    if (error instanceof HttpErrorResponse) {
        if (error.status === 0) {
            return 'No hay conexión con el servidor';
        }
        if (error.status === 403) {
            return 'No cuenta con permisos para realizar esta operación';
        }
        const cuerpo = error.error as ErrorResponse;
        if (cuerpo && typeof cuerpo === 'object' && cuerpo.mensaje) {
            return cuerpo.mensaje;
        }
    }
    return porDefecto;
}
