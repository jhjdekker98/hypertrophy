import './navbar.scss';
import {Component} from "@slyce.dev/ridr";
import NavbarTemplate from './navbar.html?raw';
import {E_ROUTE} from '../../../router/routes.ts';

export class Navbar extends Component {
    private static readonly SELECTOR_TO_ROUTE: { [k: string]: E_ROUTE } = {
        '#buttonHome': E_ROUTE.HOME,
        '#buttonDatabase': E_ROUTE.DATABASE,
        '#buttonDiary': E_ROUTE.DIARY,
        '#buttonProgress': E_ROUTE.PROGRESS
    };

    static template = <string>NavbarTemplate;

    private _onNavigate?: (route: E_ROUTE) => void;

    public onNavigate(callback: (route: E_ROUTE) => void) {
        this._onNavigate = callback;
    }

    public setActiveRoute(route: E_ROUTE) {
        for (const selector in Navbar.SELECTOR_TO_ROUTE) {
            const elem = this.element?.querySelector(selector);

            if (!elem) continue;

            elem.classList.toggle(
                'active',
                Navbar.SELECTOR_TO_ROUTE[selector] === route
            );
        }
    }

    protected onMount() {
        for (const selector in Navbar.SELECTOR_TO_ROUTE) {
            const elem = this.element?.querySelector(selector);

            if (!elem) continue;

            elem.addEventListener('click', () => {
                this._onNavigate?.(Navbar.SELECTOR_TO_ROUTE[selector]);
            });
        }
    }
}
