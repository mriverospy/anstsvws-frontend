import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionGuardService } from '../services/permission-guard.service';

/**
 * Protege una ruta por permiso. Acepta uno o varios (alcanza con tener alguno).
 *
 *   { path: 'x', component: X, canActivate: [permisoGuard], data: { permiso: 'psicofisico:ver' } }
 *
 * Es una proteccion de navegacion: la autorizacion real la hace el backend con
 * @PreAuthorize.
 */
export const permisoGuard: CanActivateFn = (route) => {
    const permisos = inject(PermissionGuardService);
    const router = inject(Router);

    const requerido = route.data?.['permiso'] as string | string[] | undefined;
    if (!requerido) {
        return true;
    }

    const lista = Array.isArray(requerido) ? requerido : [requerido];
    return lista.some((p) => permisos.hasPermission(p)) ? true : router.createUrlTree(['/home']);
};
