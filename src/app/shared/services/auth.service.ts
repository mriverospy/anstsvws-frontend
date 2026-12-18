import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, of, catchError, tap } from 'rxjs';
import { ApiResponse } from '../models/api.model';
import { LoginAntsvDatos, sesionDesdeLogin } from '../models/sesion.model';
import { API_AUTH } from './api.constants';
import { StorageManagerService } from './storage-manager.service';

/** Login, renovacion y cierre de sesion contra antsv-webservices. */
@Injectable({ providedIn: 'root' })
export class AuthService {

    constructor(
        private http: HttpClient,
        private storage: StorageManagerService,
        private router: Router,
    ) { }

    login(username: string, password: string): Observable<LoginAntsvDatos> {
        return this.http
            .post<ApiResponse<LoginAntsvDatos>>(API_AUTH.login, { username, password })
            .pipe(
                map((r) => r.datos),
                tap((datos) => this.guardar(datos)),
            );
    }

    /** Pide un par nuevo. El refresh usado queda invalidado en el backend (rotacion). */
    refrescar(): Observable<LoginAntsvDatos> {
        return this.http
            .post<ApiResponse<LoginAntsvDatos>>(API_AUTH.refresh, { refreshToken: this.storage.getRefreshToken() })
            .pipe(
                map((r) => r.datos),
                tap((datos) => this.guardar(datos)),
            );
    }

    /** Invalida los tokens en el backend y limpia la sesion local aunque la llamada falle. */
    logout(): void {
        const refreshToken = this.storage.getRefreshToken();
        const hayToken = !!this.storage.getAccessToken() || !!refreshToken;

        const llamada = hayToken
            ? this.http.post(API_AUTH.logout, { refreshToken }).pipe(catchError(() => of(null)))
            : of(null);

        llamada.pipe(finalize(() => this.cerrarLocal())).subscribe();
    }

    /** Limpia la sesion y vuelve al login, sin llamar al backend. */
    cerrarLocal(): void {
        this.storage.deleteStorage();
        this.router.navigate(['/login']);
    }

    private guardar(datos: LoginAntsvDatos): void {
        this.storage.saveAccessToken(datos.accessToken, datos.expiraEn);
        this.storage.saveRefreshToken(datos.refreshToken, datos.refreshExpiraEn);
        this.storage.saveSession(sesionDesdeLogin(datos));
    }
}
