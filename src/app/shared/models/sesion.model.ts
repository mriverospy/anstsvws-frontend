/** Usuario de la sesion (UsuarioAutenticadoDTO del backend). */
export interface UsuarioSesion {
    id: number;
    username: string;
    nombreCompleto: string;
    email?: string;
    /** Presente solo para personal de una EPSM. */
    codigoEpsm?: string | null;
    roles: string[];
    permisos: string[];
}

/** Forma en que PermissionGuardService busca los permisos. */
export interface PermisoSesion {
    authority: string;
}

export interface UserSession {
    usuario: UsuarioSesion;
    permisos: PermisoSesion[];
}

/** `datos` de POST /antsv/auth/login y /antsv/auth/refresh. */
export interface LoginAntsvDatos {
    tipo: string;
    accessToken: string;
    refreshToken: string;
    expiraEn: number;
    refreshExpiraEn: number;
    usuario: UsuarioSesion;
}

export function sesionDesdeLogin(datos: LoginAntsvDatos): UserSession {
    const usuario: UsuarioSesion = {
        ...datos.usuario,
        codigoEpsm: datos.usuario.codigoEpsm || null,
        roles: datos.usuario.roles || [],
        permisos: datos.usuario.permisos || [],
    };
    return {
        usuario,
        permisos: usuario.permisos.map((codigo) => ({ authority: codigo })),
    };
}
