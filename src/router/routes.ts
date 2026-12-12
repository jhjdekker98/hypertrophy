import type { Component } from '@slyce.dev/ridr';
import { PageHome } from '../component/page/home/pageHome.ts';
import { PageDatabase } from '../component/page/database/pageDatabase.ts';
import {PageDiary} from "../component/page/diary/pageDiary.ts";

export enum E_ROUTE {
    HOME,
    DATABASE,
    DIARY
}

export interface Route {
    name: string;
    path: string;
    page: new (root: HTMLElement) => Component;
}

export const ROUTES = new Map<E_ROUTE, Route>([
    [
        E_ROUTE.HOME,
        {
            name: 'Home',
            path: '/',
            page: PageHome
        }
    ],
    [
        E_ROUTE.DATABASE,
        {
            name: 'Database',
            path: '/database',
            page: PageDatabase
        }
    ],
    [
        E_ROUTE.DIARY,
        {
            name: 'Diary',
            path: '/diary',
            page: PageDiary
        }
    ]
]);
