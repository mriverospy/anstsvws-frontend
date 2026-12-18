/**
 * Catalogos del modulo psicofisico.
 *
 * `value` es el nombre del enum Java: es lo que Spring espera en los query params.
 * `alias` cubre los codigos cortos que algunos enums devuelven en el JSON
 * (por ejemplo SexoEnum serializa M / F / X).
 */
/** Las que colorea p-tag en PrimeNG 17.2; undefined usa el color primario del tema. */
export type Severidad = 'success' | 'info' | 'warning' | 'danger' | undefined;

export interface OpcionCatalogo {
    value: string;
    label: string;
    severidad?: Severidad;
    icono?: string;
    alias?: string[];
}

export const RESULTADOS_FINALES: OpcionCatalogo[] = [
    { value: 'APTO', label: 'Apto', severidad: 'success', icono: 'pi pi-check-circle' },
    { value: 'APTO_CON_RESTRICCIONES', label: 'Apto con restricciones', severidad: 'warning', icono: 'pi pi-exclamation-circle' },
    { value: 'NO_APTO', label: 'No apto', severidad: 'danger', icono: 'pi pi-times-circle' },
];

/**
 * ResultadoTestEnum: resultado de cada test que compone la evaluacion.
 *
 * AJUSTAR los `value` a los nombres exactos de la constante Java. Los `alias`
 * estan puestos para que la pantalla no muestre el valor crudo si el enum usa
 * otra nomenclatura; cuando confirmes el enum, podes borrar los que sobren.
 * Si llega un valor que no figura aca, `etiquetaDe` devuelve el texto tal cual.
 */
export const RESULTADOS_TEST: OpcionCatalogo[] = [
    { value: 'APROBADO', label: 'Aprobado', severidad: 'success', icono: 'pi pi-check-circle' },
    { value: 'RECHAZADO', label: 'Rechazado', severidad: 'danger', icono: 'pi pi-times-circle' },
];

export const ESTADOS_PROCESAMIENTO: OpcionCatalogo[] = [
    { value: 'RECIBIDO', label: 'Recibido', severidad: 'info' },
    { value: 'VALIDADO', label: 'Validado', severidad: 'success' },
    { value: 'RECHAZADO', label: 'Rechazado', severidad: 'danger' },
    { value: 'PROCESADO', label: 'Procesado' },
];

export const SEXOS: OpcionCatalogo[] = [
    { value: 'MASCULINO', label: 'Masculino', alias: ['M'] },
    { value: 'FEMENINO', label: 'Femenino', alias: ['F'] },
    { value: 'NO_ESPECIFICA', label: 'No especifica', alias: ['X'] },
];

export const TIPOS_ADJUNTO: OpcionCatalogo[] = [
    { value: 'PDF_RESULTADO', label: 'Resultado firmado (PDF)', icono: 'pi pi-file-pdf' },
    { value: 'FOTOGRAFIA_EVALUADO', label: 'Fotografía del evaluado', icono: 'pi pi-image' },
    { value: 'FIRMA_EVALUADO', label: 'Firma del evaluado', icono: 'pi pi-pencil' },
    { value: 'FIRMA_EVALUADOR', label: 'Firma del evaluador', icono: 'pi pi-pencil' },
];

export const RESULTADOS_TRANSMISION: OpcionCatalogo[] = [
    { value: 'true', label: 'Exitosa', severidad: 'success', icono: 'pi pi-check' },
    { value: 'false', label: 'Fallida', severidad: 'danger', icono: 'pi pi-times' },
];

export const CATALOGOS = {
    resultado: RESULTADOS_FINALES,
    resultadoTest: RESULTADOS_TEST,
    estadoProcesamiento: ESTADOS_PROCESAMIENTO,
    sexo: SEXOS,
    adjunto: TIPOS_ADJUNTO,
    transmision: RESULTADOS_TRANSMISION,
} as const;

export type NombreCatalogo = keyof typeof CATALOGOS;

export function buscarOpcion(catalogo: NombreCatalogo, valor: unknown): OpcionCatalogo | undefined {
    if (valor === null || valor === undefined || valor === '') {
        return undefined;
    }
    const texto = String(valor).toUpperCase();
    return CATALOGOS[catalogo].find(
        (o) => o.value.toUpperCase() === texto || (o.alias || []).some((a) => a.toUpperCase() === texto)
    );
}

export function etiquetaDe(catalogo: NombreCatalogo, valor: unknown): string {
    if (valor === null || valor === undefined || valor === '') {
        return '—';
    }
    return buscarOpcion(catalogo, valor)?.label ?? String(valor);
}

export function severidadDe(catalogo: NombreCatalogo, valor: unknown): Severidad {
    return buscarOpcion(catalogo, valor)?.severidad;
}

/** Color del codigo HTTP devuelto a la EPSM. */
export function severidadHttp(estado: number | null | undefined): Severidad {
    if (!estado) {
        return undefined;
    }
    if (estado < 300) {
        return 'success';
    }
    if (estado < 500) {
        return 'warning';
    }
    return 'danger';
}

// ======================================================================
//  Tests que componen la evaluacion psicofisica
// ======================================================================

/** Campos `testXxx` de ResultadoPsicofisico (mismos nombres que la entidad). */
export type CampoTest =
    | 'testVision'
    | 'testAudicion'
    | 'testBimotricidad'
    | 'testAnticipacion'
    | 'testReaccionSimple'
    | 'testReaccionesMultiples'
    | 'testPunteoLahy'
    | 'testResistenciaMonotonia';

export interface DefinicionTest {
    campo: CampoTest;
    label: string;
    /** Version corta para encabezados de tabla o espacios reducidos. */
    corto: string;
    icono: string;
    /** `nullable = false` en la entidad: la EPSM siempre debe transmitirlo. */
    obligatorio: boolean;
}

/** Orden en que se muestran en pantalla y se exportan a Excel. */
export const TESTS_PSICOFISICOS: DefinicionTest[] = [
    { campo: 'testVision', label: 'Visión', corto: 'Visión', icono: 'pi pi-eye', obligatorio: true },
    { campo: 'testAudicion', label: 'Audición', corto: 'Audición', icono: 'pi pi-volume-up', obligatorio: true },
    { campo: 'testBimotricidad', label: 'Bimotricidad', corto: 'Bimotr.', icono: 'pi pi-arrows-h', obligatorio: false },
	{ campo: 'testAnticipacion', label: 'Anticipación', corto: 'Anticip.', icono: 'pi pi-forward', obligatorio: false },
    { campo: 'testReaccionSimple', label: 'Reacción simple', corto: 'Reac. simple', icono: 'pi pi-bolt', obligatorio: false },
    { campo: 'testReaccionesMultiples', label: 'Reacciones múltiples', corto: 'Reac. múlt.', icono: 'pi pi-sitemap', obligatorio: false },
    { campo: 'testPunteoLahy', label: 'Punteo de Lahy', corto: 'Punteo Lahy', icono: 'pi pi-pencil', obligatorio: false },
    { campo: 'testResistenciaMonotonia', label: 'Resistencia a la monotonía', corto: 'Resist. monot.', icono: 'pi pi-hourglass', obligatorio: false },
];

/** Estructura minima que necesitan los helpers: evita depender del modelo. */
export type FuenteTests = Partial<Record<CampoTest, string | null | undefined>>;

export interface TestEvaluado extends DefinicionTest {
    valor?: string | null;
    etiqueta: string;
    severidad: Severidad;
    /** Clave corta para pintar los puntitos del listado. */
    estado: 'apto' | 'restringido' | 'no-apto' | 'sin-dato';
}

function estadoDeTest(valor: string | null | undefined): TestEvaluado['estado'] {
    if (valor === null || valor === undefined || valor === '') {
        return 'sin-dato';
    }
    switch (severidadDe('resultadoTest', valor)) {
        case 'success': return 'apto';
        case 'warning': return 'restringido';
        case 'danger': return 'no-apto';
        default: return 'sin-dato';
    }
}

/** Los ocho tests del registro, listos para iterar en la vista. */
export function testsDelResultado(fuente: FuenteTests | null | undefined): TestEvaluado[] {
    return TESTS_PSICOFISICOS.map((definicion) => {
        const valor = fuente ? fuente[definicion.campo] : null;
        return {
            ...definicion,
            valor,
            etiqueta: etiquetaDe('resultadoTest', valor),
            severidad: severidadDe('resultadoTest', valor),
            estado: estadoDeTest(valor),
        };
    });
}

export interface ResumenTests {
    total: number;
    informados: number;
    aptos: number;
    restringidos: number;
    noAptos: number;
    /** Tests con `nullable = false` que llegaron vacios. */
    faltanObligatorios: string[];
}

export function resumirTests(tests: TestEvaluado[]): ResumenTests {
    return {
        total: tests.length,
        informados: tests.filter((t) => t.estado !== 'sin-dato').length,
        aptos: tests.filter((t) => t.estado === 'apto').length,
        restringidos: tests.filter((t) => t.estado === 'restringido').length,
        noAptos: tests.filter((t) => t.estado === 'no-apto').length,
        faltanObligatorios: tests.filter((t) => t.obligatorio && t.estado === 'sin-dato').map((t) => t.label),
    };
}

/** "Visión: Apto · Audición: No apto · …" para el tooltip del listado. */
export function detalleTests(fuente: FuenteTests | null | undefined): string {
    return testsDelResultado(fuente).map((t) => `${t.label}: ${t.etiqueta}`).join(' · ');
}
