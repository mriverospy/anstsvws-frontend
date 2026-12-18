import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { StorageManagerService } from '../services/storage-manager.service';

/** Sin sesion, cualquier ruta del layout principal lleva al login. */
export const sesionGuard: CanActivateFn = () => {
    const storage = inject(StorageManagerService);
    return storage.haySesion() ? true : inject(Router).createUrlTree(['/login']);
};
