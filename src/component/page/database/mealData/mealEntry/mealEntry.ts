import './mealEntry.scss';
import { Component } from "@slyce.dev/ridr";
import MealEntryTemplate from './mealEntry.html?raw';
import type {Meal} from "../../../../../dto/meal.ts";
import {MealRepository} from "../../../../../db/mealRepo.ts";

enum EMealEntryMode {
    DISPLAY,
    EDIT
}

export class MealEntry extends Component {
    static template = <string>MealEntryTemplate;

    private mode: EMealEntryMode = EMealEntryMode.DISPLAY;
    private buttonDelete?: HTMLButtonElement;
    private buttonEdit?: HTMLButtonElement;
    private buttonSubmit?: HTMLButtonElement;
    private inputField?: HTMLInputElement;
    private headingText?: HTMLHeadingElement;

    private _onSubmit?: (value: string) => void;

    constructor(parent: HTMLElement,
                private readonly meal: Meal) {
        super(parent);
    }

    /**
     * Overrides the default submit behavior with a new callback.
     * @side-effect: Sets the MealEntry instance to edit mode. As such, must be called _after_ mounting.
     * @param callback new submit behavior
     */
    public onSubmit(callback: (value: string) => void): void {
        this._onSubmit = callback;
        this.toggleMode();
    }

    protected onMount() {
        this.headingText = this.element!.querySelector("h4")!;

        this.headingText.textContent = this.meal.name;
        if (this.meal.archived) {
            this.element!.setAttribute("disabled", "");
            return;
        }

        this.buttonDelete = this.element!.querySelector<HTMLButtonElement>("button.mealButtonDelete")!;
        this.buttonDelete.onclick = (async () => {
            if (!confirm(`Are you sure you want to delete/archive the meal '${this.meal.name}'? This action cannot be undone.`)) return;

            MealRepository.delete(this.meal.id).then(() => {
                this.unmount();
            }).catch(async (e: Error) => {
                if (e.message.endsWith(": 500")) {
                    await MealRepository.update(this.meal.id, { archived: true });
                    this.element!.setAttribute("disabled", "");
                    this.buttonDelete!.onclick = null;
                    this.buttonEdit!.onclick = null;
                    this.buttonSubmit!.onclick = null;
                }
            });
        });

        this.buttonEdit = this.element!.querySelector<HTMLButtonElement>("button.mealButtonEdit")!;
        this.buttonEdit.onclick = () => this.toggleMode();

        this.buttonSubmit = this.element!.querySelector<HTMLButtonElement>("button.mealButtonSubmit")!;
        this.buttonSubmit.onclick = () => this.submit();

        this.inputField = this.element!.querySelector<HTMLInputElement>("input")!;
        this.inputField.value = this.meal.name;
    }

    private toggleMode(): void {
        if (this.mode === EMealEntryMode.DISPLAY) {
            this.mode = EMealEntryMode.EDIT;

            this.buttonDelete!.hidden = true;
            this.buttonEdit!.hidden = true;
            this.headingText!.hidden = true;
            this.buttonSubmit!.hidden = false;
            this.inputField!.hidden = false;
        } else {
            this.mode = EMealEntryMode.DISPLAY;

            this.buttonDelete!.hidden = false;
            this.buttonEdit!.hidden = false;
            this.headingText!.hidden = false;
            this.buttonSubmit!.hidden = true;
            this.inputField!.hidden = true;
        }
    }

    private async submit(): Promise<void> {
        if (!this.inputField?.value || !(this.inputField.value.trim())) return;

        if (this._onSubmit !== undefined) {
            this._onSubmit(this.inputField.value);
            return;
        }

        await MealRepository.update(this.meal.id, { name: this.inputField.value });
        this.headingText!.textContent = this.inputField.value;
        this.toggleMode();
    }
}
