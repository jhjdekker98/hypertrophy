import './progressTable.scss';
import { Component } from "@slyce.dev/ridr";
import PageProgressTemplate from './progressTable.html?raw';
import {DateUtil} from "../../../../../shared/util/dateUtil.ts";
import {DynamicForm} from "../../../shared/dynamicForm/dynamicForm.ts";
import {measurementFormSchema, Measurements} from "../../../../dto/measurements.ts";
import {MeasurementsRepository} from "../../../../db/measurementsRepo.ts";
import type {IMeasurements} from "../../../../../shared/dto/measurements.ts";

export class ProgressTable extends Component {
    private static readonly MS_PER_DAY = 86400000;
    private static readonly MS_PER_WEEK = ProgressTable.MS_PER_DAY * 7;

    static template = <string>PageProgressTemplate;

    private periodStart: Date = new Date();
    private tableBody?: HTMLElement;
    private tableEnd?: HTMLTableRowElement;
    private editEntryOverlay?: HTMLDivElement;
    private editEntryForm?: DynamicForm<Measurements>;
    private prevOnScroll?: any;

    protected async onMount() {
        this.periodStart = new Date();
        this.tableBody = this.element!.querySelector("table tbody")!;
        this.tableEnd = this.element!.querySelector("#tableEnd")!;
        await this.appendNewTableRows();

        this.editEntryOverlay = this.element!.querySelector(".editEntryOverlay")!;

        this.prevOnScroll = window.onscroll;
        window.onscroll = async () => await this.lazyLoadMoreTableRows();
    }

    protected onUnmount() {
        window.onscroll = this.prevOnScroll;
    }

    private async lazyLoadMoreTableRows(): Promise<void> {
        if (!this.tableEnd || !this.isElementInView(this.tableEnd)) return;
        await this.appendNewTableRows();
    }

    private async appendNewTableRows(): Promise<void> {
        const tmpEnd = DateUtil.toDateString(this.periodStart);
        this.periodStart = DateUtil.add(this.periodStart, -ProgressTable.MS_PER_WEEK);
        (await MeasurementsRepository.getDuring(DateUtil.toDateString(this.periodStart), tmpEnd))
            .reverse()
            .forEach(m => this.appendTableRow(m));

        await this.lazyLoadMoreTableRows();
    }

    private appendTableRow(measurements: Measurements): HTMLTableRowElement {
        const dateIsLogged = Array.from(this.tableBody!.querySelectorAll("tr"))
            .find(tr => tr.querySelector("td:first-child")?.textContent === measurements.measured_at);
        if (dateIsLogged !== undefined) return dateIsLogged;

        const row = document.createElement("tr");

        const cellDate = document.createElement("td");
        cellDate.textContent = measurements.measured_at;
        row.appendChild(cellDate);

        const cellWeight = document.createElement("td");
        if (measurements.weight_kg) cellWeight.textContent = measurements.weight_kg + " kg";
        row.appendChild(cellWeight);

        const cellBodyFat = document.createElement("td");
        if (measurements.body_fat_percentage) cellBodyFat.textContent = measurements.body_fat_percentage + "%";
        row.appendChild(cellBodyFat);

        const cellCircumferences = document.createElement("td");
        if (this.hasCircumferences(measurements)) cellCircumferences.innerHTML =
            `<img src="/icon/check_24dp.svg" alt="Checkmark for circumferences"/>`;
        row.appendChild(cellCircumferences);

        row.addEventListener("click", async () => {
            if (!this.editEntryOverlay) return;

            await this.editEntryForm?.unmount();
            const onRemove = (measurements.id == -1) ? undefined : async () => {
                await MeasurementsRepository.delete(measurements.id);
                this.updateTableRow({ id: -1, measured_at: measurements.measured_at });
                this.editEntryOverlay!.hidden = true;
            };
            this.editEntryForm = new DynamicForm(
                this.editEntryOverlay!,
                measurementFormSchema,
                async (data) => {
                    if (data.id == -1) {
                        const newId = await MeasurementsRepository.create(data);
                        this.updateTableRow({...data, id: newId});
                    } else {
                        await MeasurementsRepository.update(data.id!, data);
                        this.updateTableRow(data);
                    }
                    this.editEntryOverlay!.hidden = true;
                },
                () => { this.editEntryOverlay!.hidden = true; },
                onRemove);
            this.editEntryOverlay.hidden = false;
            await this.editEntryForm.mount();
            this.editEntryForm.fill(measurements);
        });

        if (measurements.id == -1) {
            row.setAttribute("disabled", "");
        } else {
            row.removeAttribute("disabled");
        }

        this.tableBody!.appendChild(row);
        this.tableBody!.appendChild(this.tableEnd!);
        return row;
    }

    private updateTableRow(data: Partial<IMeasurements>): void {
        const updateRow = Array.from(this.tableBody!.querySelectorAll("tr"))
            .find(e => e.querySelector("td:first-child")?.textContent === data.measured_at);

        if (!updateRow) return;

        const newRow = this.appendTableRow(Measurements.from(data));
        updateRow.insertAdjacentElement("afterend", newRow);
        updateRow.remove();
    }

    private hasCircumferences(measurements: Measurements): boolean {
        return measurements.waist_cm !== null ||
            measurements.chest_cm !== null ||
            measurements.shoulder_cm !== null ||
            measurements.neck_cm !== null ||
            measurements.hips_cm !== null ||
            measurements.upper_arms_cm !== null ||
            measurements.lower_arms_cm !== null ||
            measurements.upper_legs_cm !== null ||
            measurements.lower_legs_cm !== null;
    }

    private isElementInView(e: HTMLElement): boolean {
        return e.getBoundingClientRect().top <= (window.innerHeight || document.documentElement.clientHeight);
    }
}
