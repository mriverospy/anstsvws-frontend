import { HttpErrorResponse } from '@angular/common/http';

/**
 * Contratos comunes de antsv-webservices.
 * Toda respuesta exitosa viene en ApiResponse<T>; los listados, en PageResponse<T> (base 0).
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
