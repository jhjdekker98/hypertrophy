import './barGraph.scss';
import { Component } from "@slyce.dev/ridr";
import BarGraphTemplate from './barGraph.html?raw';
import {Chart, type ChartConfiguration, type ChartTypeRegistry, registerables} from "chart.js";
import {CssUtil} from "../../../util/cssUtil.ts";

interface IBarGraphDataPoint {
    value: number|null;
    label: string;
}

export class BarGraph extends Component {
    private static readonly BAR_HEIGHT_EMS = 1.5;

    static template = <string>BarGraphTemplate;

    constructor(parent: HTMLElement,
                private readonly data: IBarGraphDataPoint[]) {
        super(parent);
    }


    protected async onMount() {
        Chart.register(...registerables);

        const canvasBg = this.element!.querySelector<HTMLCanvasElement>("#graphBg")!;
        const canvasFg = this.element!.querySelector<HTMLCanvasElement>("#graphFg")!;

        canvasBg.height = this.data.length * parseInt(CssUtil.getPropertyValue('font-size')) * BarGraph.BAR_HEIGHT_EMS;
        canvasFg.height = canvasBg.height;

        new Chart(canvasBg, this.getChartConfig('transparent'));

        new Chart(canvasFg, this.getChartConfig(
            `color-mix(${CssUtil.getPropertyValue('--col-accent')} 25%, transparent 75%)`,
            CssUtil.getPropertyValue('--col-accent'),
            1));

        this.element!.style.height = `${Math.ceil(canvasBg.getBoundingClientRect().height)}px`;
    }

    private getChartConfig(bgColor: string, borderColor?: string, borderWidth?: number): ChartConfiguration<keyof ChartTypeRegistry, (number | null)[], string> {
        return {
            type: "bar",
            data: {
                labels: this.data.map(dp => dp.label),
                datasets: [{
                    data: this.data.map(dp => dp.value),
                    backgroundColor: bgColor,
                    borderColor,
                    borderWidth,
                    borderSkipped: false,
                }]
            },
            options: {
                indexAxis: 'y',
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        };
    }
}
