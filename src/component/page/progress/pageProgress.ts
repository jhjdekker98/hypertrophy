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

        const tabsParent = this.element!.querySelector<HTMLDivElement>(".tabs")!;
        const tabButtons = tabsParent.querySelectorAll<HTMLButtonElement>("button");
        const afterMountGraphs = () => {
            const periodSelector = this.graphs!.element!.querySelector<HTMLDivElement>(".periodSelector")!;
            periodSelector.style.top = Math.ceil(tabsParent.clientHeight) + "px";
        };
        tabButtons[0].addEventListener("click", () => {
            this.table?.unmount();
            tabButtons[1].classList.remove("primary");
            tabButtons[0].classList.add("primary");
            this.graphs?.mount().then(() => afterMountGraphs());
        });
        tabButtons[1].addEventListener("click", () => {
            this.graphs?.unmount();
            tabButtons[1].classList.add("primary");
            tabButtons[0].classList.remove("primary");
            this.table?.mount().then(() => {
                const ths = this.table!.element!.querySelectorAll<HTMLElement>(".progressTable table th");
                ths.forEach(th => th.style.top = Math.ceil(tabsParent.clientHeight) + "px");

                const overlay = this.table!.element!.querySelector<HTMLDivElement>(".editEntryOverlay")!;
                overlay.style.top = Math.ceil(tabsParent.clientHeight) + "px";
            });
        });

        this.graphs.onClickLogBodyData(() => tabButtons[1].click());
        await this.graphs.mount();
        afterMountGraphs();
    }
}
