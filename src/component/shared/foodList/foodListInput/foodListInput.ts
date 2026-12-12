import './foodListInput.scss';
import { Component } from "@slyce.dev/ridr";
import FoodListInputTemplate from './foodListInput.html?raw';
import type { IServingOption } from "../../../../../shared/dto/servingOption.ts";
import {NumberUtil} from "../../../../util/numberUtil.ts";

export interface FoodListInputOptions {
    quantity?: number;
    servingOptionId?: number;
    allowDelete?: boolean;
}

export class FoodListInput extends Component {
    static template = <string>FoodListInputTemplate;

    private _onSubmit: (servingOption: IServingOption, quantity: number) => void = () => {};
    private _onDelete: () => void = () => {};

    private foodListInputTitle?: HTMLHeadingElement;
    private foodListInputSubtitle?: HTMLSpanElement;
    private foodListInputKcal?: HTMLHeadingElement;

    private portionSelect?: HTMLSelectElement;
    private portionMultiplier?: HTMLInputElement;
    private portionSubmit?: HTMLButtonElement;
    private portionDelete?: HTMLButtonElement;

    private quantity: number = 1;
    private selectedServingOption?: IServingOption;

    constructor(
        parent: HTMLElement,
        private readonly title: string,
        private readonly subtitle: string,
        private readonly kcalPerReferenceServing: number,
        private readonly servingOptions: IServingOption[],
        private readonly options: FoodListInputOptions = {}
    ) {
        super(parent);
    }

    public onSubmit(callback: (servingOption: IServingOption, quantity: number) => void): void {
        this._onSubmit = callback;
    }

    public onDelete(callback: () => void): void {
        this._onDelete = callback;
    }

    protected onMount() {
        this.foodListInputTitle = this.element!.querySelector("#foodListInputTitle")!;
        this.foodListInputSubtitle = this.element!.querySelector("#foodListInputSubtitle")!;
        this.foodListInputKcal = this.element!.querySelector("#foodListInputKcal")!;

        this.foodListInputTitle.textContent = this.title;
        this.foodListInputSubtitle.textContent = this.subtitle;

        this.portionSelect = this.element!.querySelector(".foodListInputBody select")!;

        for (const servingOption of this.servingOptions) {
            const option = document.createElement("option");
            option.value = servingOption.id.toString();
            option.label = `${servingOption.option_number}${servingOption.option_unit}`;
            this.portionSelect.appendChild(option);
        }

        this.selectedServingOption =
            this.servingOptions.find(option => option.id === this.options.servingOptionId)
            ?? this.servingOptions[0];

        if (this.selectedServingOption) {
            this.portionSelect.value = this.selectedServingOption.id.toString();
        }

        this.portionSelect.addEventListener("change", () => {
            this.selectedServingOption = this.servingOptions.find(
                option => option.id === Number(this.portionSelect!.value)
            );

            this.updateKcalLabel();
        });

        this.portionMultiplier = this.element!.querySelector(".foodListInputBody input")!;
        this.portionMultiplier.value = String(this.options.quantity ?? 1);
        this.portionMultiplier.addEventListener("input", () => this.updateKcalLabel());

        this.portionSubmit = this.element!.querySelector("#foodListInputSubmit")!;
        this.portionSubmit.addEventListener("click", () => {
            if (this.selectedServingOption && this.quantity > 0) {
                this._onSubmit(this.selectedServingOption, this.quantity);
            }
        });

        this.portionDelete = this.element!.querySelector("#foodListInputDelete")!;
        this.portionDelete.hidden = !this.options.allowDelete;
        this.portionDelete.addEventListener("click", () => this._onDelete());

        this.updateKcalLabel();
    }

    private updateKcalLabel() {
        const quantity = Number(this.portionMultiplier?.value ?? 1);
        this.quantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;

        const servingMultiplier = this.selectedServingOption?.default_servings_per_option ?? 0;

        this.foodListInputKcal!.textContent =
            NumberUtil.setPrecision(this.kcalPerReferenceServing * servingMultiplier * this.quantity, 2) + "kcal";

        if (this.portionSubmit) {
            this.portionSubmit.disabled = this.quantity <= 0 || !this.selectedServingOption;
        }
    }
}
