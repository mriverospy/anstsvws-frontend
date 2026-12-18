import { animate, style, transition, trigger } from '@angular/animations';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AppComponent } from './app.component';
import { AppMainComponent } from './app.main.component';
import { UserSession } from './shared/models/sesion.model';
import { AuthService } from './shared/services/auth.service';
import { highlightMenuMatch, MenuSearchGroup, MenuSearchService } from './shared/services/menu-search.service';
import { StorageManagerService } from './shared/services/storage-manager.service';

/** Descripcion legible de los roles del backend. */
const NOMBRES_ROL: Record<string, string> = {
    ROLE_ADMIN: 'Administrador',
    ROLE_USER: 'Funcionario ANTSV',
    ROLE_EPSM: 'EPSM - Transmisión',
    ROLE_EPSM_CONSULTA: 'EPSM - Consulta',
    ROLE_EPSM_AUDITOR: 'EPSM - Auditoría',
};

@Component({
    selector: 'app-topbar',
    templateUrl: './app.topbar.component.html',
    animations: [
        trigger('topbarActionPanelAnimation', [
            transition(':enter', [
                style({ opacity: 0, transform: 'scaleY(0.8)' }),
                animate('.12s cubic-bezier(0, 0, 0.2, 1)', style({ opacity: 1, transform: '*' })),
            ]),
            transition(':leave', [animate('.1s linear', style({ opacity: 0 }))]),
        ]),
    ],
})
export class AppTopBarComponent implements OnInit, OnDestroy {

    sesion: UserSession | null;
    busqueda = '';
    resultados: MenuSearchGroup[] = [];
    mostrarResultados = false;

    private subscriptions = new Subscription();

    constructor(
        public appMain: AppMainComponent,
        public app: AppComponent,
        private auth: AuthService,
        private router: Router,
        private storage: StorageManagerService,
        private menuSearch: MenuSearchService,
    ) {
        this.sesion = this.storage.getCurrenSession();
        this.busqueda = this.menuSearch.getQuery();
    }

    get nombreUsuario(): string {
        return this.sesion?.usuario?.nombreCompleto || this.sesion?.usuario?.username || '';
    }

    get iniciales(): string {
        const partes = this.nombreUsuario.split(/\s+/).filter(Boolean);
        const letras = partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : (partes[0] || '?').substring(0, 2);
        return letras.toUpperCase();
    }

    get rolPrincipal(): string {
        const roles = this.sesion?.usuario?.roles || [];
        return roles.length ? (NOMBRES_ROL[roles[0]] || roles[0]) : '';
    }

    get roles(): string[] {
        return (this.sesion?.usuario?.roles || []).map((r) => NOMBRES_ROL[r] || r);
    }

    get codigoEpsm(): string | null {
        return this.sesion?.usuario?.codigoEpsm || null;
    }

    get cantidadResultados(): number {
        return this.resultados.reduce((total, grupo) => total + grupo.items.length, 0);
    }

    ngOnInit(): void {
        this.subscriptions.add(this.menuSearch.query$.subscribe((q) => {
            if (q !== this.busqueda) {
                this.busqueda = q;
            }
            if (!q.trim()) {
                this.mostrarResultados = false;
            }
        }));
        this.subscriptions.add(this.menuSearch.results$.subscribe((r) => (this.resultados = r)));
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
    }

    onBusqueda(): void {
        this.menuSearch.setQuery(this.busqueda);
        this.mostrarResultados = true;
    }

    onFoco(): void {
        this.mostrarResultados = true;
    }

    onBlur(): void {
        window.setTimeout(() => (this.mostrarResultados = false), 160);
    }

    limpiarBusqueda(): void {
        this.menuSearch.clear();
        this.busqueda = '';
        this.resultados = [];
        this.mostrarResultados = false;
    }

    resaltar(texto: string): string {
        return highlightMenuMatch(texto, this.busqueda);
    }

    irA(item: { routerLink?: string[] }): void {
        if (item?.routerLink) {
            this.router.navigate(item.routerLink);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.limpiarBusqueda();
    }

    cerrarSesion(event: Event): void {
        event.preventDefault();
        this.appMain.activeTopbarItem = null;
        this.auth.logout();
    }
}
