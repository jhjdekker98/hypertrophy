import type { Component } from '@slyce.dev/ridr';
import { E_ROUTE, ROUTES } from './routes.ts';

export class Router {
    private page?: Component;
    private pageData?: unknown;

    private _onNavigate?: (route: E_ROUTE) => void;
    private static _instance?: Router;

    private constructor(private readonly root: HTMLElement) {
        window.addEventListener('popstate', () => {
            this._navigate(window.location.pathname, false);
        });
    }

    public static getInstance(root?: HTMLElement): Router {
        if (!Router._instance) {
            if (!root) throw new Error('Cannot instantiate Router without root element');
            Router._instance = new Router(root);
        }
        return Router._instance;
    }

    public static onNavigate(callback: (route: E_ROUTE) => void) {
        Router.getInstance()._onNavigate = callback;
    }

    public static navigate(path: string, addToHistory: boolean = true, data?: unknown): Promise<void> {
        return Router.getInstance()._navigate(path, addToHistory, data);
    }

    public static getData<T>(): T | undefined {
        return Router.getInstance().pageData as T | undefined;
    }

    private async _navigate(path: string, addToHistory: boolean = true, data?: unknown): Promise<void> {
        if (this.page && window.location.pathname === path) {
            return;
        }

        const entry = [...ROUTES.entries()].find(
            ([, route]) => route.path === path
        );

        if (!entry) {
            throw new Error(`Unknown route: ${path}`);
        }

        const [routeId, route] = entry;

        if (addToHistory) {
            window.history.pushState(null, '', path);
        }

        await this.page?.unmount();

        this.pageData = data;
        this.page = new route.page(this.root);
        await this.page.mount();

        this._onNavigate?.(routeId);
    }
}
