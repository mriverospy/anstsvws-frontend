import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppMainComponent } from './app.main.component';
import { HomeComponent } from './home/home.component';
import { LoginComponent } from './login/login.component';
import { PSICOFISICO_ROUTES } from './psicofisico/psicofisico.routes';
import { UsuariosComponent } from './usuarios/usuarios.component';
import { permisoGuard } from './shared/guards/permiso.guard';
import { sesionGuard } from './shared/guards/sesion.guard';

const routes: Routes = [
    {
        path: '',
        component: AppMainComponent,
        canActivate: [sesionGuard],
        children: [
            { path: '', redirectTo: 'home', pathMatch: 'full' },
            { path: 'home', component: HomeComponent },
            { path: 'usuarios', component: UsuariosComponent, canActivate: [permisoGuard], data: { permiso: 'usuarios:ver' } },
            ...PSICOFISICO_ROUTES,
            // Nuevos modulos: agregar aca sus rutas.
        ],
    },
    { path: 'login', component: LoginComponent },
    { path: '**', redirectTo: '' },
];

@NgModule({
    imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
    exports: [RouterModule],
})
export class AppRoutingModule { }
