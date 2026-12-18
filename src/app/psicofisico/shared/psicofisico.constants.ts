/**
 * Rutas y permisos del modulo psicofisico.
 *
 * Las rutas son relativas: el proxy de desarrollo (proxy.config.json) envia
 * /antsv/* a antsv-webservices, cuyo context-path es /antsv.
 */
export const PSICOFISICO_API = {
    resultados: 'antsv/api/v1/resultados-psicofisicos',
    logs: 'antsv/api/v1/resultados-psicofisicos/logs',
} as const;

/** Codigos de la tabla permiso (creados en V4__resultado_aptitud_psicofisica.sql). */
export const PERMISOS_PSICOFISICO = {
    VER_RESULTADOS: 'psicofisico:ver',
    DESCARGAR: 'psicofisico:descargar',
    VER_LOG: 'psicofisico:auditar',
} as const;

export const RUTAS_PSICOFISICO = {
    resultados: '/psicofisico/resultados',
    logTransmisiones: '/psicofisico/log-transmisiones',
} as const;

/** Tope de filas al exportar a Excel, para no saturar el navegador ni la API. */
export const MAXIMO_FILAS_EXPORTACION = 10000;
