import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AppComponent } from './app.component';
import { AppMainComponent } from './app.main.component';
import { menuPsicofisico } from './psicofisico/psicofisico.menu';
import {
    getMenuDisplayPath,
    highlightMenuMatch,
    MenuSearchGroup,
    MenuSearchService,
} from './shared/services/menu-search.service';
import { PermissionGuardService } from './shared/services/permission-guard.service';

/**
 * Menu lateral. Cada modulo aporta su seccion con una funcion que decide la
 * visibilidad segun los permisos (ver psicofisico/psicofisico.menu.ts).
 * Para agregar un modulo: sumar su funcion al arreglo de `model`.
 */
@Component({
    selector: 'app-menu',
    styleUrls: ['./app.menu.component.scss'],
    template: `
        <a class="menu-brand-header" routerLink="/home" aria-label="Ir al inicio">
            <span class="menu-brand-header__texto">
                <strong>ANTSV</strong>
                <small>Tránsito y Seguridad Vial</small>
            </span>
        </a>

        <div class="menu-search-container menu-search-container--sidebar">
            <div class="menu-search-wrapper">
                <i class="pi pi-search menu-search-icon"></i>
                <input type="text" placeholder="Buscar en el menú..." [(ngModel)]="searchQuery"
                    (input)="onSearchInput()" class="menu-search-input" autocomplete="off" />
            </div>
        </div>

        <ul class="layout-menu" [class.layout-menu--hidden-by-search]="searchQuery && searchQuery.trim() !== ''">
            <li app-menuitem class="menu-home-item" [item]="homeMenuItem" [index]="-1" [root]="false"></li>
            <ng-container *ngFor="let item of model; let i = index;">
                <li *ngIf="item" app-menuitem [item]="item" [index]="i" [root]="true"></li>
            </ng-container>
        </ul>

        <div class="menu-search-results" *ngIf="searchQuery && searchQuery.trim() !== ''">
            <div class="menu-search-results__header">
                <span class="menu-search-results__title">Resultados</span>
                <button type="button" class="menu-search-results__clear" (click)="clearSearch()">Limpiar</button>
            </div>

            <ng-container *ngIf="groupedResults.length; else noMenuResults">
                <div *ngFor="let group of groupedResults" class="menu-search-group">
                    <div class="menu-search-group__header">{{ group.section }}</div>
                    <ul class="menu-search-group__list">
                        <li *ngFor="let result of group.items" class="menu-search-item">
                            <button type="button" class="menu-search-item__button" (click)="navigateToItem(result.item)">
                                <span class="menu-search-item__icon" *ngIf="result.item.icon"><i [class]="result.item.icon"></i></span>
                                <span class="menu-search-item__body">
                                    <span class="menu-search-item__label" [innerHTML]="highlightMatch(result.item.label, searchQuery)"></span>
                                    <span class="menu-search-item__path" *ngIf="result.displayPath">{{ result.displayPath }}</span>
                                </span>
                                <i class="pi pi-arrow-right menu-search-item__arrow" aria-hidden="true"></i>
                            </button>
                        </li>
                    </ul>
                </div>
            </ng-container>

            <ng-template #noMenuResults>
                <div class="menu-search-empty">
                    <i class="pi pi-search-minus" aria-hidden="true"></i>
                    <p>Sin resultados para <strong>"{{ searchQuery }}"</strong></p>
                </div>
            </ng-template>
        </div>

        <div class="menu-sidebar-footer" *ngIf="!searchQuery || searchQuery.trim() === ''">
            <button type="button" class="menu-sidebar-collapse" (click)="collapseMenu($event)">
                <i class="pi pi-angle-double-left"></i>
                <span>Colapsar</span>
            </button>
        </div>
    `,
})
export class AppMenuComponent implements OnInit, OnDestroy {

    model: any[] = [];
    searchQuery = '';
    groupedResults: MenuSearchGroup[] = [];

    readonly homeMenuItem = {
        label: 'Inicio',
        icon: 'pi pi-fw pi-home',
        routerLink: ['/home'],
        visible: true,
    };

    private allMenuItems: any[] = [];
    private subscriptions = new Subscription();

    constructor(
        public app: AppComponent,
        public appMain: AppMainComponent,
        private permissionService: PermissionGuardService,
        private menuSearchService: MenuSearchService,
        private router: Router,
    ) { }

    ngOnInit(): void {
        this.searchQuery = this.menuSearchService.getQuery();
        this.subscriptions.add(
            this.menuSearchService.query$.subscribe((query) => {
                if (query === this.searchQuery) {
                    return;
                }
                this.searchQuery = query;
                this.onSearch(query);
            })
        );

        this.model = [
            menuPsicofisico(this.permissionService),
            { label: 'Administración', icon: 'pi pi-fw pi-cog', visible: this.permissionService.hasRole('ADMIN'), items: [{ label: 'Usuarios', icon: 'pi pi-fw pi-users', routerLink: ['/usuarios'] }] },
        ];

        this.initializeSearchableItems();
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
    }

    onSearchInput(): void {
        this.menuSearchService.setQuery(this.searchQuery);
        this.onSearch(this.searchQuery);
    }

    collapseMenu(event: Event): void {
        event.preventDefault();
        event.stopPropagation();
        const menuOpen = this.appMain.mobileMenuActive
            || this.appMain.menuActive
            || (this.appMain.isStatic() && !this.appMain.staticMenuDesktopInactive);
        if (menuOpen) {
            this.appMain.onMenuButtonClick(event);
        }
    }

    highlightMatch(text: string, query: string): string {
        return highlightMenuMatch(text, query);
    }

    clearSearch(): void {
        this.menuSearchService.clear();
        this.searchQuery = '';
        this.groupedResults = [];
    }

    navigateToItem(item: any): void {
        if (item?.routerLink) {
            this.router.navigate(item.routerLink);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.clearSearch();
    }

    // ------------------------------------------------------------------
    // Busqueda
    // ------------------------------------------------------------------

    private onSearch(texto: string): void {
        const query = this.normalizar(texto);
        if (!query) {
            this.groupedResults = [];
            this.menuSearchService.setResults([]);
            return;
        }

        const encontrados = this.allMenuItems
            .filter((r) => this.normalizar(r.item.label).includes(query) || this.normalizar(r.breadcrumb).includes(query))
            .map((r) => ({ ...r, matchScore: this.puntaje(this.normalizar(r.item.label), query) }))
            .sort((a, b) => b.matchScore - a.matchScore);

        this.groupedResults = this.agruparPorSeccion(encontrados);
        this.menuSearchService.setResults(this.groupedResults);
    }

    private initializeSearchableItems(): void {
        this.allMenuItems = [{
            item: this.homeMenuItem,
            breadcrumb: 'Inicio',
            displayPath: '',
            section: 'Inicio',
        }];
        this.extraer(this.model, '');
    }

    private extraer(items: any[], rutaPadre: string): void {
        (items || []).forEach((item) => {
            if (item?.visible === false || !item?.label) {
                return;
            }
            const ruta = rutaPadre ? `${rutaPadre} > ${item.label}` : item.label;
            if (item.items?.length) {
                this.extraer(item.items, ruta);
            } else if (item.routerLink) {
                this.allMenuItems.push({
                    item,
                    breadcrumb: ruta,
                    displayPath: getMenuDisplayPath(ruta),
                    section: rutaPadre ? rutaPadre.split(' > ')[0] : item.label,
                });
            }
        });
    }

    private puntaje(texto: string, query: string): number {
        if (texto === query) {
            return 100;
        }
        if (texto.startsWith(query)) {
            return 80;
        }
        return texto.includes(query) ? 60 : 20;
    }

    private normalizar(valor: string): string {
        return (valor || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    }

    private agruparPorSeccion(resultados: any[]): MenuSearchGroup[] {
        const grupos = new Map<string, MenuSearchGroup['items']>();
        resultados.forEach((r) => {
            if (!grupos.has(r.section)) {
                grupos.set(r.section, []);
            }
            grupos.get(r.section).push({
                item: r.item,
                breadcrumb: r.breadcrumb,
                displayPath: r.displayPath || getMenuDisplayPath(r.breadcrumb),
                section: r.section,
            });
        });
        return Array.from(grupos.entries())
            .map(([section, items]) => ({ section, items }))
            .sort((a, b) => a.section.localeCompare(b.section));
    }
}
