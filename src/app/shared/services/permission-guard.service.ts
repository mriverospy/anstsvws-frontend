import { Injectable } from '@angular/core';
import { StorageManagerService } from './storage-manager.service';

/** Consulta los permisos de la sesion (codigos recurso:accion de la tabla permiso). */
@Injectable({ providedIn: 'root' })
export class PermissionGuardService {

    constructor(private storageManager: StorageManagerService) { }

    hasPermission(permiso: string): boolean {
        const sesion = this.storageManager.getCurrenSession();
        return !!sesion?.permisos?.some((p) => p.authority === permiso);
    }

    hasAnyPermission(...permisos: string[]): boolean {
        return permisos.some((p) => this.hasPermission(p));
    }

    hasRole(rol: string): boolean {
        const codigo = rol.startsWith('ROLE_') ? rol : `ROLE_${rol}`;
        return !!this.storageManager.getCurrenSession()?.usuario?.roles?.includes(codigo);
    }
}
