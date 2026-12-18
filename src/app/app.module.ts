import { registerLocaleData } from '@angular/common';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import localePy from '@angular/common/locales/es-PY';
import { LOCALE_ID, NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HashLocationStrategy, LocationStrategy } from '@angular/common';
import { MessageService } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { RippleModule } from 'primeng/ripple';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';

import { UsuariosComponent } from './usuarios/usuarios.component';
import { AppRoutingModule } from './app-routing.module';
import { AppBreadcrumbComponent } from './app.breadcrumb.component';
import { AppBreadcrumbService } from './app.breadcrumb.service';
import { AppComponent } from './app.component';
import { AppMainComponent } from './app.main.component';
import { AppMenuComponent } from './app.menu.component';
import { MenuService } from './app.menu.service';
import { AppMenuitemComponent } from './app.menuitem.component';
import { AppTopBarComponent } from './app.topbar.component';
import { HomeComponent } from './home/home.component';
import { LoginComponent } from './login/login.component';
import { PsicofisicoModule } from './psicofisico/psicofisico.module';
import { AuthorizationHeaderInterceptor } from './shared/services/authorization-header.interceptor';
import { RefreshTokenInterceptor } from './shared/services/refresh-token.interceptor';

registerLocaleData(localePy, 'es-PY');

@NgModule({
    declarations: [
        AppComponent,
        AppMainComponent,
        AppTopBarComponent,
        AppMenuComponent,
        AppMenuitemComponent,
        AppBreadcrumbComponent,
        LoginComponent,
        HomeComponent,
        UsuariosComponent,
    ],
    imports: [
        BrowserModule,
        BrowserAnimationsModule,
        HttpClientModule,
        FormsModule,
        ReactiveFormsModule,
        AppRoutingModule,
        // PrimeNG usado por el layout, el login y el inicio
        BreadcrumbModule,
        ButtonModule,
        DialogModule,
        InputTextModule,
        MessageModule,
        RippleModule,
        TagModule,
        ToastModule,
        TooltipModule,
        // Modulos funcionales
        PsicofisicoModule,
    ],
    providers: [
        // El orden importa: primero se agrega el token, despues se maneja el 401.
        { provide: HTTP_INTERCEPTORS, useClass: AuthorizationHeaderInterceptor, multi: true },
        { provide: HTTP_INTERCEPTORS, useClass: RefreshTokenInterceptor, multi: true },
        // URLs con # : el sitio funciona en cualquier servidor web sin reglas de reescritura.
        { provide: LocationStrategy, useClass: HashLocationStrategy },
        { provide: LOCALE_ID, useValue: 'es-PY' },
        MenuService,
        AppBreadcrumbService,
        MessageService,
    ],
    bootstrap: [AppComponent],
})
export class AppModule { }
