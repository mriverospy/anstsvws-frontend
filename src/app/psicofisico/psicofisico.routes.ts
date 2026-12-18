import { Routes } from '@angular/router';
import { permisoGuard } from '../shared/guards/permiso.guard';
import { LogTransmisionListComponent } from './log-transmision/log-transmision-list/log-transmision-list.component';
import { ResultadoPsicofisicoListComponent } from './resultado-psicofisico/resultado-psicofisico-list/resultado-psicofisico-list.component';
import { PERMISOS_PSICOFISICO } from './shared/psicofisico.constants';

/**
 * Se agregan dentro de `children` de AppMainComponent en app-routing.module.ts:
 *
 *   children: [
 *     ...,
 *     ...PSICOFISICO_ROUTES,
 *   ]
 */
export const PSICOFISICO_ROUTES: Routes = [
    {
        path: 'psicofisico/resultados',
        component: ResultadoPsicofisicoListComponent,
        canActivate: [permisoGuard],
        data: { permiso: PERMISOS_PSICOFISICO.VER_RESULTADOS },
    },
    {
        path: 'psicofisico/log-transmisiones',
        component: LogTransmisionListComponent,
        canActivate: [permisoGuard],
        data: { permiso: PERMISOS_PSICOFISICO.VER_LOG },
    },
];
