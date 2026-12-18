import { Injectable } from '@angular/core';
import { UserSession } from '../models/sesion.model';

/**
 * Guarda tokens (cookies) y datos de sesion (sessionStorage).
 *
 * Los tokens van en cookies con SameSite=Strict; en http://localhost los navegadores
 * aceptan el atributo Secure, en otros hosts se requiere https.
 */
@Injectable({ providedIn: 'root' })
export class StorageManagerService {

    private static readonly COOKIE_ACCESO = 'antsv_access_token';
    private static readonly COOKIE_REFRESCO = 'antsv_refresh_token';
    private static readonly CLAVE_SESION = 'antsv_sesion';

    saveAccessToken(token: string, segundos?: number): void {
        this.setCookie(StorageManagerService.COOKIE_ACCESO, token, segundos ?? 24 * 3600);
    }

    saveRefreshToken(token: string, segundos?: number): void {
        this.setCookie(StorageManagerService.COOKIE_REFRESCO, token, segundos ?? 7 * 24 * 3600);
    }

    getAccessToken(): string | null {
        return this.getCookie(StorageManagerService.COOKIE_ACCESO);
    }

    getRefreshToken(): string | null {
        return this.getCookie(StorageManagerService.COOKIE_REFRESCO);
    }

    saveSession(sesion: UserSession): void {
        window.sessionStorage.setItem(StorageManagerService.CLAVE_SESION, JSON.stringify(sesion));
    }

    /** Se conserva el nombre del template para no romper codigo existente. */
    getCurrenSession(): UserSession | null {
        const texto = window.sessionStorage.getItem(StorageManagerService.CLAVE_SESION);
        if (!texto) {
            return null;
        }
        try {
            return JSON.parse(texto) as UserSession;
        } catch {
            return null;
        }
    }

    haySesion(): boolean {
        return !!this.getCurrenSession() && !!(this.getAccessToken() || this.getRefreshToken());
    }

    deleteStorage(): void {
        window.sessionStorage.removeItem(StorageManagerService.CLAVE_SESION);
        this.eraseCookie(StorageManagerService.COOKIE_ACCESO);
        this.eraseCookie(StorageManagerService.COOKIE_REFRESCO);
    }

    private setCookie(nombre: string, valor: string, segundos: number): void {
        const seguro = location.protocol === 'https:' || location.hostname === 'localhost' ? '; secure' : '';
        document.cookie = `${nombre}=${encodeURIComponent(valor || '')}; max-age=${segundos}; path=/; samesite=strict${seguro}`;
    }

    private getCookie(nombre: string): string | null {
        const prefijo = nombre + '=';
        for (const parte of document.cookie.split(';')) {
            const c = parte.trim();
            if (c.startsWith(prefijo)) {
                const valor = decodeURIComponent(c.substring(prefijo.length));
                return valor || null;
            }
        }
        return null;
    }

    private eraseCookie(nombre: string): void {
        document.cookie = `${nombre}=; max-age=0; path=/; samesite=strict`;
    }
}
