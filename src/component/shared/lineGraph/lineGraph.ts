import './lineGraph.scss';
import { Component } from "@slyce.dev/ridr";
import LineGraphTemplate from './lineGraph.html?raw';
import {Chart, type ChartConfiguration, type ChartTypeRegistry, registerables} from "chart.js";
import {CssUtil} from "../../../util/cssUtil.ts";

export class LineGraph extends Component {
    static template = <string>LineGraphTemplate;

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

        new Chart(canvasBg, this.getChartConfig('transparent'));
        new Chart(canvasFg, this.getChartConfig(CssUtil.getPropertyValue('--col-accent')));

        this.element!.style.height = `calc(${Math.ceil(canvasBg.getBoundingClientRect().height)}px + 2em)`;
    }

    private getChartConfig(color: string): ChartConfiguration<keyof ChartTypeRegistry, (number | null)[], string> {
        return {
            type: "line",
            data: {
                labels: this.xLabels,
                datasets: [{
                    data: this.data,
                    borderColor: color,
                    pointBorderColor: color,
                    pointHitRadius: 20,
                }]
            },
            options: {
                animation: false,
                interaction: {
                    mode: 'index',
                    intersect: true,
                },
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
                },
                // @ts-ignore - spanGaps definitely exists, but the defined type does not have it
                spanGaps: true
            },
            plugins: [{
                id: 'enableAnimationsAfterInitialRender',
                afterRender: (chart) => {
                    if (chart.options.animation === false) {
                        chart.options.animation = {};
                    }
                }
            }]
        };
    }
}
