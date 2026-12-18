import { Component } from '@angular/core';
import { AppBreadcrumbService } from '../app.breadcrumb.service';
import { PERMISOS_PSICOFISICO, RUTAS_PSICOFISICO } from '../psicofisico/shared/psicofisico.constants';
import { PermissionGuardService } from '../shared/services/permission-guard.service';
import { StorageManagerService } from '../shared/services/storage-manager.service';

interface Acceso {
    titulo: string;
    descripcion: string;
    icono: string;
    ruta: string;
    color: string;
}

/** Pantalla de bienvenida con accesos directos segun los permisos del usuario. */
@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
})
export class HomeComponent {

    readonly nombre: string;
    readonly codigoEpsm: string | null;
    readonly accesos: Acceso[];
    readonly saludo: string;

    constructor(
        breadcrumb: AppBreadcrumbService,
        storage: StorageManagerService,
        permisos: PermissionGuardService,
    ) {
        breadcrumb.setItems([{ label: 'Inicio' }]);

        const usuario = storage.getCurrenSession()?.usuario;
        // this.nombre = (usuario?.nombreCompleto || usuario?.username || '').split(' ')[0];
        this.nombre = (usuario?.nombreCompleto || usuario?.username || '').trim();
        this.codigoEpsm = usuario?.codigoEpsm || null;

        const hora = new Date().getHours();
        this.saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

        const todos: (Acceso & { permiso: string })[] = [
            {
                titulo: 'Consulta de evaluados',
                descripcion: 'Registros de aptitud psicofísica transmitidos por las EPSM, con su resultado y documentos.',
                icono: 'pi pi-id-card',
                ruta: RUTAS_PSICOFISICO.resultados,
                color: 'teal',
                permiso: PERMISOS_PSICOFISICO.VER_RESULTADOS,
            },
            {
                titulo: 'Log de transmisiones',
                descripcion: 'Cada intento de transmisión, exitoso o fallido, con la respuesta emitida a la EPSM.',
                icono: 'pi pi-history',
                ruta: RUTAS_PSICOFISICO.logTransmisiones,
                color: 'indigo',
                permiso: PERMISOS_PSICOFISICO.VER_LOG,
            },
        ];
        this.accesos = todos.filter((a) => permisos.hasPermission(a.permiso));
    }
}
