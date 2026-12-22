import './progressGraphs.scss';
import { Component } from "@slyce.dev/ridr";
import ProgressGraphsTemplate from './progressGraphs.html?raw';
import {LineGraph} from "../../../shared/lineGraph/lineGraph.ts";
import {DateUtil} from "../../../../../shared/util/dateUtil.ts";
import {Measurements} from "../../../../dto/measurements.ts";
import {MeasurementsRepository} from "../../../../db/measurementsRepo.ts";

export class ProgressGraphs extends Component {
    private static readonly MS_PER_DAY = 86400000;
    private static readonly MS_PER_WEEK = ProgressGraphs.MS_PER_DAY * 7;
    private static readonly MS_PER_MONTH = ProgressGraphs.MS_PER_DAY * 30;
    private static readonly MS_PER_YEAR = ProgressGraphs.MS_PER_DAY * 365;

    static template = <string>ProgressGraphsTemplate;

    private _onClickLogBodyData?: () => void;
    private periodStart: Date | null = null;
    private periodEnd: Date | null = null;
    private bfGraph?: LineGraph;

    public onClickLogBodyData(callback: () => void): void {
        this._onClickLogBodyData = callback;
    }

    protected async onMount() {
        const periodButtons = this.element!.querySelectorAll(".periodSelector button");
        periodButtons[0]!.addEventListener("click", () => {
            periodButtons.forEach(e => e.classList.remove("primary"));
            periodButtons[0]!.classList.add("primary");
            this.setPeriod(0, "all");
        });
        periodButtons[1]!.addEventListener("click", () => {
            periodButtons.forEach(e => e.classList.remove("primary"));
            periodButtons[1]!.classList.add("primary");
            this.setPeriod(2, "w");
        });
        periodButtons[2]!.addEventListener("click", () => {
            periodButtons.forEach(e => e.classList.remove("primary"));
            periodButtons[2]!.classList.add("primary");
            this.setPeriod(1, "m");
        });
        periodButtons[3]!.addEventListener("click", () => {
            periodButtons.forEach(e => e.classList.remove("primary"));
            periodButtons[3]!.classList.add("primary");
            this.setPeriod(6, "m");
        });
        periodButtons[4]!.addEventListener("click", () => {
            periodButtons.forEach(e => e.classList.remove("primary"));
            periodButtons[4]!.classList.add("primary");
            alert("custom - not yet implemented");
        });

        this.element!.querySelector(".actions button")!.addEventListener("click", async () => {
            if (this._onClickLogBodyData) this._onClickLogBodyData();
        });

        this.refreshGraphs();
    }

    private setPeriod(count: number, timeframe: "w"|"m"|"y"|"all") {
        if (timeframe === "all") {
            this.periodStart = null;
            this.periodEnd = null;
            this.refreshGraphs();
            return;
        }

        let mul = 0;
        switch (timeframe) {
            case "w":
                mul = ProgressGraphs.MS_PER_WEEK;
                break;
            case "m":
                mul = ProgressGraphs.MS_PER_MONTH;
                break;
            case "y":
                mul = ProgressGraphs.MS_PER_YEAR;
                break;
        }

        this.periodStart = new Date(new Date().getTime() - (count * mul));
        this.periodEnd = new Date();
        this.refreshGraphs();
    }

    private async refreshGraphs() {
        let measurements: Measurements[];
        if (this.periodStart && this.periodEnd) {
            measurements = await MeasurementsRepository.getDuring(
                DateUtil.toDateString(this.periodStart), DateUtil.toDateString(this.periodEnd));
        } else {
            measurements = await MeasurementsRepository.getAll();
            const minIndex = measurements.findIndex(m => m.body_fat_percentage !== null);
            if (minIndex !== -1) {
                const maxIndex = measurements.findLastIndex(m => m.body_fat_percentage !== null) + 1;
                measurements = measurements.slice(minIndex, maxIndex);
            }
        }

        await this.bfGraph?.unmount();
        this.bfGraph = new LineGraph(
            this.element!.querySelector(`div#bfGraph`)!,
            measurements.map(m => m.body_fat_percentage!),
            measurements.map(m => m.measured_at.substring(5)),
            '%');
        await this.bfGraph.mount();
    }
}
