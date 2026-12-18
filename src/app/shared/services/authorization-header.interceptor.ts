import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_AUTH } from './api.constants';
import { StorageManagerService } from './storage-manager.service';

/** Agrega Authorization: Bearer a las llamadas al backend, salvo login y refresh. */
@Injectable()
export class AuthorizationHeaderInterceptor implements HttpInterceptor {

    constructor(private storage: StorageManagerService) { }

    intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
        const token = this.storage.getAccessToken();
        const esPublica = req.url.includes(API_AUTH.login) || req.url.includes(API_AUTH.refresh);

        if (!token || esPublica || req.headers.has('Authorization')) {
            return next.handle(req);
        }
        return next.handle(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
    }
}
