import { Injectable } from '@angular/core';
import { PermissionGuardService } from 'src/app/shared/services/permission-guard.service';
import { StorageManagerService } from 'src/app/shared/services/storage-manager.service';
import { PERMISOS_PSICOFISICO } from './psicofisico.constants';

/**
 * Lo que la pantalla necesita saber del usuario: permisos y EPSM.
 *
 * El alcance real lo aplica el backend (AlcanceEpsm). Aca solo se usa para no
 * mostrar filtros que no tienen efecto y para rotular la vista.
 */
@Injectable({ providedIn: 'root' })
export class SesionPsicofisicoService {

    constructor(
        private permisos: PermissionGuardService,
        private storage: StorageManagerService,
    ) { }

    get puedeVerResultados(): boolean {
        return this.permisos.hasPermission(PERMISOS_PSICOFISICO.VER_RESULTADOS);
    }

    get puedeDescargar(): boolean {
        return this.permisos.hasPermission(PERMISOS_PSICOFISICO.DESCARGAR);
    }

    get puedeVerLog(): boolean {
        return this.permisos.hasPermission(PERMISOS_PSICOFISICO.VER_LOG);
    }

    /** EPSM del usuario, o null si es funcionario de la ANTSV. */
    get codigoEpsm(): string | null {
        const sesion: any = this.storage.getCurrenSession();
        const codigo = sesion?.usuario?.codigoEpsm;
        return codigo && String(codigo).trim() ? String(codigo).trim() : null;
    }

    get estaAcotadoAEpsm(): boolean {
        return this.codigoEpsm !== null;
    }
}
