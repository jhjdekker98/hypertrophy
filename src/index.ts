import './index.scss'
import {Navbar} from "./component/shared/navbar/navbar.ts";
import {Router} from "./router/router.ts";
import {ROUTES} from "./router/routes.ts";

// Find app root and mount frontend
const appRoot = document.getElementById("app")!;

// Create a router and navbar to handle navigation
Router.getInstance(appRoot);
const navbar = new Navbar(appRoot);
navbar.onNavigate(route => {
    const routeDefinition = ROUTES.get(route);
    if (!routeDefinition) throw new Error(`Unknown route: ${route}`);
    Router.navigate(routeDefinition.path);
});
Router.onNavigate(route => navbar.setActiveRoute(route));
await navbar.mount();
await Router.navigate(window.location.pathname);

const navbarSpacer = document.createElement("div");

navbarSpacer.style.height = Math.round(navbar.element?.getBoundingClientRect().height ?? 0) + "px";
appRoot.parentElement?.appendChild(navbarSpacer);
