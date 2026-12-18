/**
 * Rutas relativas a la raiz del sitio. En desarrollo, proxy.config.json envia
 * /antsv/* a antsv-webservices (context-path /antsv). En produccion, el servidor
 * web debe publicar el backend bajo la misma ruta.
 */
export const API_AUTH = {
    login: 'antsv/auth/login',
    refresh: 'antsv/auth/refresh',
    logout: 'antsv/auth/logout',
    sesion: 'antsv/auth/me',
} as const;
