import { HttpParams, HttpResponse } from '@angular/common/http';
import * as XLSX from 'xlsx';

/**
 * Arma los query params omitiendo vacios. Las fechas viajan como yyyy-MM-dd en hora
 * local: toISOString() pasaria a UTC y en Paraguay correria el dia.
 */
export function construirParams(valores: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    Object.entries(valores).forEach(([clave, valor]) => {
        if (valor === null || valor === undefined) {
            return;
        }
        if (valor instanceof Date) {
            params = params.set(clave, fechaIso(valor));
            return;
        }
        const texto = String(valor).trim();
        if (texto !== '') {
            params = params.set(clave, texto);
        }
    });
    return params;
}

export function fechaIso(fecha: Date): string {
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mm}-${dd}`;
}

/** Lee el nombre de Content-Disposition (filename* o filename). */
export function nombreDeArchivo(respuesta: HttpResponse<Blob>, porDefecto: string): string {
    const cabecera = respuesta.headers.get('Content-Disposition');
    if (!cabecera) {
        return porDefecto;
    }
    const extendido = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(cabecera);
    if (extendido) {
        try {
            return decodeURIComponent(extendido[1].trim().replace(/^"|"$/g, ''));
        } catch {
            /* se intenta con filename */
        }
    }
    const simple = /filename\s*=\s*"?([^";]+)"?/i.exec(cabecera);
    return simple ? simple[1].trim() : porDefecto;
}

export function guardarBlob(blob: Blob, nombre: string): void {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ColumnaExportacion<T> {
    titulo: string;
    valor: (fila: T) => string | number | boolean | Date | null | undefined;
    ancho?: number;
}

export function exportarExcel<T>(nombreBase: string, hoja: string, columnas: ColumnaExportacion<T>[], filas: T[]): void {
    const encabezado = columnas.map((c) => c.titulo);
    const cuerpo = filas.map((fila) => columnas.map((c) => {
        const v = c.valor(fila);
        return v === undefined ? null : v;
    }));

    const libro = XLSX.utils.book_new();
    const planilla = XLSX.utils.aoa_to_sheet([encabezado, ...cuerpo], { cellDates: true });
    planilla['!cols'] = columnas.map((c) => ({ wch: c.ancho ?? Math.max(12, c.titulo.length + 2) }));
    XLSX.utils.book_append_sheet(libro, planilla, hoja.substring(0, 31));

    const marca = fechaIso(new Date()).replace(/-/g, '');
    XLSX.writeFile(libro, `${nombreBase}_${marca}.xlsx`);
}

/** Convierte el texto yyyy-MM-ddTHH:mm:ss del backend en Date local para Excel. */
export function aFecha(valor: string | null | undefined): Date | null {
    if (!valor) {
        return null;
    }
    const fecha = new Date(valor);
    return isNaN(fecha.getTime()) ? null : fecha;
}
