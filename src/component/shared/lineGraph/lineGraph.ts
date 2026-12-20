import './lineGraph.scss';
import { Component } from "@slyce.dev/ridr";
import PageProgressTemplate from './lineGraph.html?raw';
import {Chart, registerables} from "chart.js";
import {CssUtil} from "../../../util/cssUtil.ts";

export class LineGraph extends Component {
    static template = <string>PageProgressTemplate;

    constructor(parent: HTMLElement,
                private readonly data: number[],
                private readonly dataLabel: string,
                private readonly xLabels: string[]) {
        super(parent);
    }


    protected async onMount() {
        Chart.register(...registerables);
        const canvasBg = this.element!.querySelector<HTMLCanvasElement>("#graphBg")!;
        const canvasFg = this.element!.querySelector<HTMLCanvasElement>("#graphFg")!;

        new Chart(canvasBg, {
            type: "line",
            data: {
                labels: this.xLabels,
                datasets: [{
                    label: this.dataLabel,
                    data: this.data,
                    backgroundColor: 'transparent',
                    borderColor: 'transparent'
                }]
            },
            options: {
                animation: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        new Chart(canvasFg, {
            type: "line",
            data: {
                labels: this.xLabels,
                datasets: [{
                    label: this.dataLabel,
                    data: this.data,
                    borderColor: CssUtil.getPropertyValue('--col-accent'),
                    pointBorderColor: CssUtil.getPropertyValue('--col-accent'),
                }]
            },
            options: {
                animation: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
}
