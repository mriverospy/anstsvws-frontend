import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface MenuSearchResult {
    item: {
        label: string;
        icon?: string;
        routerLink?: string[];
    };
    breadcrumb: string;
    displayPath: string;
    section: string;
}

export interface MenuSearchGroup {
    section: string;
    items: MenuSearchResult[];
}

export function getMenuDisplayPath(breadcrumb: string): string {
    const parts = (breadcrumb || '').split(' > ').filter(Boolean);
    if (parts.length <= 1) {
        return '';
    }
    return parts.slice(0, -1).join(' › ');
}

export function highlightMenuMatch(text: string, query: string): string {
    if (!query || !text) {
        return text || '';
    }
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return text.replace(regex, '<mark class="menu-search-mark">$1</mark>');
}

@Injectable({
    providedIn: 'root'
})
export class MenuSearchService {
    private readonly querySubject = new BehaviorSubject('');
    private readonly resultsSubject = new BehaviorSubject<MenuSearchGroup[]>([]);

    readonly query$ = this.querySubject.asObservable();
    readonly results$ = this.resultsSubject.asObservable();

    setQuery(query: string): void {
        this.querySubject.next(query ?? '');
    }

    getQuery(): string {
        return this.querySubject.getValue();
    }

    setResults(results: MenuSearchGroup[]): void {
        this.resultsSubject.next(results ?? []);
    }

    getResults(): MenuSearchGroup[] {
        return this.resultsSubject.getValue();
    }

    clear(): void {
        this.setQuery('');
        this.setResults([]);
    }
}
