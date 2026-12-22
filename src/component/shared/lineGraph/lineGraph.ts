import './lineGraph.scss';
import { Component } from "@slyce.dev/ridr";
import PageProgressTemplate from './lineGraph.html?raw';
import {Chart, registerables} from "chart.js";
import {CssUtil} from "../../../util/cssUtil.ts";

export class LineGraph extends Component {
    static template = <string>PageProgressTemplate;

    constructor(parent: HTMLElement,
                private readonly data: (number|null)[],
                private readonly xLabels: string[],
                private readonly dataLabel: string) {
        super(parent);
    }


    protected async onMount() {
        Chart.register(...registerables);

        const mainHeader = this.element!.querySelector<HTMLHeadingElement>("h2")!;
        const subHeader = this.element!.querySelector<HTMLHeadingElement>("h3")!;
        const canvasBg = this.element!.querySelector<HTMLCanvasElement>("#graphBg")!;
        const canvasFg = this.element!.querySelector<HTMLCanvasElement>("#graphFg")!;

        const titleData = this.data.toReversed().find(x => x !== null);
        if (titleData !== undefined) {
            mainHeader.textContent = titleData.toString();
            subHeader.textContent = this.dataLabel;
        }

        const options = {
            animation: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            spanGaps: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    ticks: {
                        display: false
                    }
                }
            }
        };

        new Chart(canvasBg, {
            type: "line",
            data: {
                labels: this.xLabels,
                datasets: [{
                    data: this.data,
                    backgroundColor: 'transparent',
                    borderColor: 'transparent'
                }]
            },
            // @ts-ignore
            options
        });

        new Chart(canvasFg, {
            type: "line",
            data: {
                labels: this.xLabels,
                datasets: [{
                    data: this.data,
                    borderColor: CssUtil.getPropertyValue('--col-accent'),
                    pointBorderColor: CssUtil.getPropertyValue('--col-accent'),
                }]
            },
            // @ts-ignore
            options
        });

        this.element!.style.height = `calc(${Math.ceil(canvasBg.getBoundingClientRect().height)}px + 2em)`;
    }
}
