import type { Component } from '@slyce.dev/ridr';
import { PageHome } from '../component/page/home/pageHome.ts';
import { PageDatabase } from '../component/page/database/pageDatabase.ts';
import {PageDiary} from "../component/page/diary/pageDiary.ts";
import {PageProgress} from "../component/page/progress/pageProgress.ts";

export enum E_ROUTE {
    HOME,
    DATABASE,
    DIARY,
    PROGRESS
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
    ],
    [
        E_ROUTE.PROGRESS,
        {
            name: 'Progress',
            path: '/progress',
            page: PageProgress
        }
    ]
]);
