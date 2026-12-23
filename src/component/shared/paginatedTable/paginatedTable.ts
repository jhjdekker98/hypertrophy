import './paginatedTable.scss';
import { Component } from '@slyce.dev/ridr';
import PaginatedTableTemplate from './paginatedTable.html?raw';
import type {Page} from "../../../../shared/dto/page.ts";

export interface TableColumn<T> {
    key: keyof T;
    label?: string;
    subtitle?: keyof T;
}

export type PageProvider<T> = (
    like: string,
    start: number,
    pageSize: number
) => Promise<Page<T>>;

export class PaginatedTable<T extends object> extends Component {
    static template = <string>PaginatedTableTemplate;

    private currentPage: Page<T> | null = null;

    constructor(parent: HTMLElement,
                private readonly getPage: PageProvider<T>,
                private readonly columns?: TableColumn<T>[],
                private readonly onRowClick?: (item: T) => void) {
        super(parent);
    }

    public async refresh(): Promise<void> {
        await this.loadPage(this.currentPage?.start ?? 0);
    }

    protected onMount(): void {
        const previousButton = this.element!.querySelector<HTMLButtonElement>('.previous')!;
        const nextButton = this.element!.querySelector<HTMLButtonElement>('.next')!;

        previousButton.addEventListener('click', () => {
            if (this.currentPage && this.currentPage.start > 0) {
                this.loadPage(this.currentPage.start - this.currentPage.maxSize);
            }
        });

        nextButton.addEventListener('click', () => {
            if (!this.currentPage) return;

            const nextStart = this.currentPage.start + this.currentPage.maxSize;

            if (nextStart < this.currentPage.total) {
                this.loadPage(nextStart);
            }
        });

        this.loadPage(0);
    }

    private async loadPage(start: number): Promise<void> {
        try {
            const page = await this.getPage('', start, 10);
            this.currentPage = page;

            this.renderTable(page);
            this.renderPagination(page);
        } catch (error) {
            console.error('Failed to load table data:', error);
        }
    }

    private getVisiblePages(current: number, total: number): number[] {
        if (total <= 5) {
            return Array.from({ length: total }, (_, i) => i + 1);
        }

        let start = Math.max(2, current - 1);
        let end = Math.min(total - 1, current + 1);

        // Keep three middle pages where possible.
        if (current <= 2) {
            start = 2;
            end = 4;
        } else if (current >= total - 1) {
            start = total - 3;
            end = total - 1;
        }

        return [
            1,
            ...Array.from({ length: end - start + 1 }, (_, i) => start + i),
            total
        ];
    }

    private renderTable(page: Page<T>): void {
        const tableHead = this.element!.querySelector('thead')!;
        const tableBody = this.element!.querySelector('tbody')!;

        tableHead.replaceChildren();
        tableBody.replaceChildren();

        const columns: TableColumn<T>[] = this.columns ??
            (page.data.length > 0
                ? Object.keys(page.data[0]).map(key => ({
                    key: key as keyof T
                }))
                : []);

        // Render header
        const headerRow = document.createElement('tr');

        for (const column of columns) {
            const th = document.createElement('th');
            th.textContent = column.label ?? String(column.key);
            headerRow.appendChild(th);
        }

        tableHead.appendChild(headerRow);

        // Render data
        for (const item of page.data) {
            const row = document.createElement('tr');

            for (const column of columns) {
                const cell = document.createElement('td');
                const value = item[column.key];
                const subtitle = column.subtitle ? String(item[column.subtitle]) : null;

                cell.textContent = value == null ? '' : String(value);
                if (subtitle) {
                    cell.insertAdjacentHTML("beforeend", `<span class="subtitle">${subtitle}</span>`);
                }
                row.appendChild(cell);
            }

            if (this.onRowClick) {
                row.addEventListener('click', () => this.onRowClick!(item));
                row.classList.add('clickable');
            }

            tableBody.appendChild(row);
        }
    }

    private renderPagination(page: Page<T>): void {
        const pagination = this.element!.querySelector('.pagination')!;
        const pagesContainer = pagination.querySelector('.pages')!;

        const previousButton = pagination.querySelector<HTMLButtonElement>('.previous')!;
        const nextButton = pagination.querySelector<HTMLButtonElement>('.next')!;

        const totalPages = Math.ceil(page.total / page.maxSize);
        const currentPageNumber = Math.floor(page.start / page.maxSize) + 1;

        previousButton.disabled = currentPageNumber <= 1;
        nextButton.disabled = currentPageNumber >= totalPages;

        pagesContainer.replaceChildren();

        for (const pageNumber of this.getVisiblePages(currentPageNumber, totalPages)) {
            const button = document.createElement('button');

            button.classList.add('button');
            button.type = 'button';
            button.textContent = String(pageNumber);
            button.disabled = pageNumber === currentPageNumber;

            button.addEventListener('click', () => {
                this.loadPage((pageNumber - 1) * page.maxSize);
            });

            pagesContainer.appendChild(button);
        }
    }
}
