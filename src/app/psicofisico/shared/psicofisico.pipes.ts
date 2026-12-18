import { Pipe, PipeTransform } from '@angular/core';
import { etiquetaDe, NombreCatalogo, severidadDe, severidadHttp, Severidad } from './psicofisico.catalogos';

/** {{ row.resultadoFinal | psfEtiqueta:'resultado' }} */
@Pipe({ name: 'psfEtiqueta' })
export class PsfEtiquetaPipe implements PipeTransform {
    transform(valor: unknown, catalogo: NombreCatalogo): string {
        return etiquetaDe(catalogo, valor);
    }
}

/** [severity]="row.resultadoFinal | psfSeveridad:'resultado'" ; con 'http' usa el codigo HTTP. */
@Pipe({ name: 'psfSeveridad' })
export class PsfSeveridadPipe implements PipeTransform {
    transform(valor: unknown, catalogo: NombreCatalogo | 'http'): Severidad {
        return catalogo === 'http' ? severidadHttp(valor as number) : severidadDe(catalogo, valor);
    }
}

/** Muestra un guion largo cuando el dato no vino. */
@Pipe({ name: 'psfVacio' })
export class PsfVacioPipe implements PipeTransform {
    transform(valor: unknown, reemplazo = '—'): unknown {
        return valor === null || valor === undefined || valor === '' ? reemplazo : valor;
    }
}

/** 248391 -> 242,6 KB */
@Pipe({ name: 'psfBytes' })
export class PsfBytesPipe implements PipeTransform {
    transform(bytes: number | null | undefined): string {
        if (bytes === null || bytes === undefined) {
            return '—';
        }
        const unidades = ['B', 'KB', 'MB', 'GB'];
        let valor = bytes;
        let indice = 0;
        while (valor >= 1024 && indice < unidades.length - 1) {
            valor /= 1024;
            indice++;
        }
        const decimales = indice === 0 ? 0 : 1;
        return `${valor.toLocaleString('es-PY', { maximumFractionDigits: decimales, minimumFractionDigits: decimales })} ${unidades[indice]}`;
    }
}
