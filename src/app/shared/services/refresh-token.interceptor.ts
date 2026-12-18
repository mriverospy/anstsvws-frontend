import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { LoginAntsvDatos } from '../models/sesion.model';
import { API_AUTH } from './api.constants';
import { AuthService } from './auth.service';
import { StorageManagerService } from './storage-manager.service';

/**
 * Ante un 401, renueva el token con /antsv/auth/refresh y reintenta la peticion una vez.
 *
 * Si varias peticiones fallan a la vez, comparten una unica renovacion: el backend
 * rota el refresh token y un segundo intento con el mismo token seria rechazado.
 */
@Injectable()
export class RefreshTokenInterceptor implements HttpInterceptor {

    private renovacionEnCurso: Observable<LoginAntsvDatos> | null = null;

    constructor(
        private storage: StorageManagerService,
        private injector: Injector,
    ) { }

    intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
        return next.handle(req).pipe(
            catchError((error: unknown) => {
                if (!(error instanceof HttpErrorResponse) || error.status !== 401 || this.esDeAutenticacion(req)) {
                    return throwError(() => error);
                }
                if (!this.storage.getRefreshToken()) {
                    this.auth.cerrarLocal();
                    return throwError(() => error);
                }
                return this.renovar().pipe(
                    switchMap((datos) => next.handle(
                        req.clone({ setHeaders: { Authorization: `Bearer ${datos.accessToken}` } }))),
                    catchError((errorRenovacion) => {
                        this.auth.cerrarLocal();
                        return throwError(() => errorRenovacion);
                    }),
                );
            }),
        );
    }

    private renovar(): Observable<LoginAntsvDatos> {
        if (!this.renovacionEnCurso) {
            this.renovacionEnCurso = this.auth.refrescar().pipe(
                finalize(() => (this.renovacionEnCurso = null)),
                shareReplay(1),
            );
        }
        return this.renovacionEnCurso;
    }

    private esDeAutenticacion(req: HttpRequest<unknown>): boolean {
        return [API_AUTH.login, API_AUTH.refresh, API_AUTH.logout].some((ruta) => req.url.includes(ruta));
    }

    /** AuthService usa HttpClient: se resuelve tarde para evitar la dependencia circular. */
    private get auth(): AuthService {
        return this.injector.get(AuthService);
    }
}
