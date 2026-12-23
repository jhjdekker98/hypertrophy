import './servingOptionEditor.scss';
import { Component } from "@slyce.dev/ridr";
import ServingOptionEditorTemplate from './servingOptionEditor.html?raw';
import type {ServingOptionInput} from "../../../dto/servingOption.ts";

export class ServingOptionEditor extends Component {
    static template = <string>ServingOptionEditorTemplate;

    private optionsContainer?: HTMLDivElement;
    private options: ServingOptionInput[] = [];

    constructor(
        parent: HTMLElement,
        options: ServingOptionInput[]
    ) {
        super(parent);
        this.options = options.map(option => ({ ...option }));
    }

    protected onMount() {
        this.optionsContainer = this.element!.querySelector(".servingOptions")!;

        this.element!.querySelector("button.addServingOption")!
            .addEventListener("click", () => this.addOption());

        this.updateOptions();
    }

    public getOptions(): ServingOptionInput[] {
        return this.options.map(option => ({ ...option }));
    }

    private addOption() {
        this.options.push({
            option_number: 1,
            option_unit: 'g',
            default_servings_per_option: 1
        });

        this.updateOptions();
    }

    private updateOptions() {
        this.optionsContainer!.innerHTML = "";

        this.options.forEach((option, index) => {
            const row = document.createElement("div");
            row.classList.add("servingOption");

            const numberInput = document.createElement("input");
            numberInput.type = "number";
            numberInput.step = "0.01";
            numberInput.min = "0.01";
            numberInput.value = String(option.option_number);
            numberInput.placeholder = "Amount";
            numberInput.addEventListener("input", () => {
                option.option_number = Number(numberInput.value);
            });

            const unitInput = document.createElement("input");
            unitInput.type = "text";
            unitInput.value = option.option_unit;
            unitInput.placeholder = "Unit";
            unitInput.addEventListener("input", () => {
                option.option_unit = unitInput.value;
            });

            const multiplierInput = document.createElement("input");
            multiplierInput.type = "number";
            multiplierInput.step = "0.01";
            multiplierInput.min = "0.01";
            multiplierInput.value = String(option.default_servings_per_option);
            multiplierInput.placeholder = "Reference servings";
            multiplierInput.addEventListener("input", () => {
                option.default_servings_per_option = Number(multiplierInput.value);
            });

            const removeButton = document.createElement("button");
            removeButton.classList.add("button");
            removeButton.type = "button";
            removeButton.textContent = "Remove";
            removeButton.disabled = index === 0;
            removeButton.addEventListener("click", () => {
                this.options.splice(index, 1);
                this.updateOptions();
            });

            row.append(numberInput, unitInput, multiplierInput, removeButton);
            this.optionsContainer!.appendChild(row);
        });
    }
}
