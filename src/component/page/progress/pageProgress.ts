import './pageProgress.scss';
import { Component } from "@slyce.dev/ridr";
import PageProgressTemplate from './pageProgress.html?raw';
import {ProgressTable} from "./progressTable/progressTable.ts";
import {ProgressGraphs} from "./progressGraphs/progressGraphs.ts";

export class PageProgress extends Component {

    static template = <string>PageProgressTemplate;

    private graphs?: ProgressGraphs;
    private table?: ProgressTable;

    protected async onMount() {
        this.graphs = new ProgressGraphs(this.element!);
        this.table = new ProgressTable(this.element!);

        const tabButtons = this.element!.querySelectorAll<HTMLButtonElement>(".tabs button");
        tabButtons[0].addEventListener("click", () => {
            this.table?.unmount();
            tabButtons[1].classList.remove("primary");
            tabButtons[0].classList.add("primary");
            this.graphs?.mount();
        });
        tabButtons[1].addEventListener("click", () => {
            this.graphs?.unmount();
            tabButtons[1].classList.add("primary");
            tabButtons[0].classList.remove("primary");
            this.table?.mount();
        });

        this.graphs.onClickLogBodyData(() => tabButtons[1].click());

        this.graphs.mount();
    }
}
