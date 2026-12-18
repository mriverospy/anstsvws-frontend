import { PermissionGuardService } from '../shared/services/permission-guard.service';
import { PERMISOS_PSICOFISICO, RUTAS_PSICOFISICO } from './shared/psicofisico.constants';

/**
 * Seccion de menu. En app.menu.component.ts, dentro de `this.model = [ ... ]`:
 *
 *   menuPsicofisico(this.permissionService),
 */
export function menuPsicofisico(permisos: PermissionGuardService) {
    const verResultados = permisos.hasPermission(PERMISOS_PSICOFISICO.VER_RESULTADOS);
    const verLog = permisos.hasPermission(PERMISOS_PSICOFISICO.VER_LOG);

    return {
        label: 'Aptitud psicofísica',
        visible: verResultados || verLog,
        items: [
            {
                label: 'Consulta de evaluados',
                icon: 'pi pi-fw pi-id-card',
                routerLink: [RUTAS_PSICOFISICO.resultados],
                visible: verResultados,
            },
            {
                label: 'Log de transmisiones',
                icon: 'pi pi-fw pi-history',
                routerLink: [RUTAS_PSICOFISICO.logTransmisiones],
                visible: verLog,
            },
        ],
    };
}
