import './progressGraphs.scss';
import { Component } from "@slyce.dev/ridr";
import ProgressGraphsTemplate from './progressGraphs.html?raw';
import {LineGraph} from "../../../shared/lineGraph/lineGraph.ts";
import {DateUtil} from "../../../../../shared/util/dateUtil.ts";
import {Measurements} from "../../../../dto/measurements.ts";
import {MeasurementsRepository} from "../../../../db/measurementsRepo.ts";
import {MathUtil} from "../../../../util/mathUtil.ts";
import {BarGraph} from "../../../shared/barGraph/barGraph.ts";
import {PopupDateSelector} from "./popupDateSelector/popupDateSelector.ts";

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
    private bmGraph?: LineGraph;
    private fmGraph?: LineGraph;
    private bcGraph?: BarGraph;

    public onClickLogBodyData(callback: () => void): void {
        this._onClickLogBodyData = callback;
    }

    protected async onMount() {
        this.periodStart = null;
        this.periodEnd = null;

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
        // @ts-ignore
        periodButtons[4]!.addEventListener("click", (e: MouseEvent) => {
            const popupDateSelector = new PopupDateSelector(this.element!, e.clientX, e.clientY);
            popupDateSelector.onSubmit((start, end) => {
                periodButtons.forEach(e => e.classList.remove("primary"));
                periodButtons[4]!.classList.add("primary");
                this.periodStart = start;
                this.periodEnd = end;
                this.refreshGraphs();
            })
            popupDateSelector.mount();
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
        }

        // (re)populate bfGraph
        await this.bfGraph?.unmount();
        this.bfGraph = new LineGraph(
            this.element!.querySelector(`div#bfGraph`)!,
            measurements.map(m => m.body_fat_percentage!),
            measurements.map(m => m.measured_at.substring(5)),
            '%');
        await this.bfGraph.mount();

        // (re)populate bmGraph
        await this.bmGraph?.unmount();
        this.bmGraph = new LineGraph(
            this.element!.querySelector(`div#bmGraph`)!,
            measurements.map(m => m.weight_kg!),
            measurements.map(m => m.measured_at.substring(5)),
            'kg');
        await this.bmGraph.mount();

        // (re)populate fmGraph
        await this.fmGraph?.unmount();
        const bodyFatPercentages = MathUtil.interpolate(measurements.map(m => m.body_fat_percentage));
        const fmMeasurements = measurements.map((m, i) => {
            const weight = m.weight_kg;
            const bodyFat = bodyFatPercentages[i];

            return (weight === null || bodyFat === null) ? {
                num: null,
                label: m.measured_at.substring(5)
            } : {
                num: MathUtil.setPrecision(bodyFat / 100 * weight, 2),
                label: m.measured_at.substring(5)
            };
        }).filter(n => n !== undefined);
        this.fmGraph = new LineGraph(
            this.element!.querySelector(`div#fmGraph`)!,
            fmMeasurements.map(m => m.num),
            fmMeasurements.map(m => m.label),
            'kg');
        await this.fmGraph.mount();

        // (re)populate bcGraph
        await this.bcGraph?.unmount();
        const volumeMeasurements = this.countVolumeMeasurements(measurements);
        this.bcGraph = new BarGraph(this.element!.querySelector(`div#bcGraph`)!, volumeMeasurements);
        await this.bcGraph.mount();

        // Set up graph sections height and scroll
        const graphSections = this.element!.querySelectorAll<HTMLDivElement>(".graphSection");
        graphSections.forEach(gs => {
            const graphs = gs.querySelectorAll<HTMLDivElement>(".graphParent");
            if (graphs.length === 0) return;

            gs.style.height = Math.ceil(graphs[0].clientHeight) + "px";
            for (let i = 0; i < graphs.length; i++) {
                graphs[i].style.left = `${i*100}%`;
            }
        });
    }

    private countVolumeMeasurements(measurements: Measurements[]): {label: string, value: number}[] {
        let base = Measurements.minimal(-1, '');
        measurements.forEach(m => {
            Object.keys({...base, ...m}).map(key => {
                // @ts-ignore
                base[key] = m[key] || base[key];
            });
        });

        return [
            { label: 'Waist', value: base.waist_cm || 0 },
            { label: 'Chest', value: base.chest_cm || 0 },
            { label: 'Shoulder', value: base.shoulder_cm || 0 },
            { label: 'Neck', value: base.neck_cm || 0 },
            { label: 'Hips', value: base.hips_cm || 0 },
            { label: 'Upper arms', value: base.upper_arms_cm || 0 },
            { label: 'Lower arms', value: base.lower_arms_cm || 0 },
            { label: 'Upper legs', value: base.upper_legs_cm || 0 },
            { label: 'Lower legs', value: base.lower_legs_cm || 0 },
        ];
    }
}
