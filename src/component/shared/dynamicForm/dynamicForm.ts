import './dynamicForm.scss';
import {Component} from "@slyce.dev/ridr";
import DynamicFormTemplate from './dynamicForm.html?raw';
import type {FormField, FormSchema} from "../../../util/formSchema.ts";
import {NumberUtil} from "../../../util/numberUtil.ts";

export class DynamicForm<T> extends Component {
    static template = <string>DynamicFormTemplate;
    private mounted: boolean = false;

    private formBody?: HTMLDivElement;
    private formButtons?: HTMLDivElement;

    constructor(
        parent: HTMLElement,
        private readonly schema: FormSchema<T>,
        private readonly onSubmit: (data: Partial<T>) => void | Promise<void>,
        private readonly onCancel?: () => void,
        private readonly onRemove?: () => void | Promise<void>
    ) {
        super(parent);
    }

    protected async onMount() {
        this.formBody = this.element!.querySelector(".dfBody")!;
        this.formButtons = this.element!.querySelector(".dfButtons")!;
        const form: HTMLFormElement = this.element! as HTMLFormElement;

        for (const [key, config] of Object.entries(this.schema) as [keyof T, FormField][]) {
            if (!config) continue;

            const input = this.createHtmlInput(key.toString(), config);
            this.formBody.appendChild(input);
        }

        const submitButton = document.createElement('button');
        submitButton.classList.add("button", "primary", "p-big");
        submitButton.type = 'submit';
        submitButton.textContent = 'Submit';

        this.formButtons.appendChild(submitButton);

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const formData = new FormData(form);
            const data: Partial<T> = {};

            for (const [key, config] of Object.entries(this.schema) as [keyof T, FormField][]) {
                if (!config) continue;

                const value = formData.get(key.toString());

                if (value === null || value === '') {
                    continue;
                }

                (data as Record<string, unknown>)[key.toString()] =
                    config.type === 'number' ? Number(value) : value;
            }

            await this.onSubmit(data);
        });


        const cancelButton = document.createElement('button');
        cancelButton.classList.add("button", "p-big");
        cancelButton.type = 'button';
        cancelButton.textContent = 'Cancel';
        cancelButton.addEventListener("click", () => {
            this.onCancel?.();
            this.unmount();
        });
        this.formButtons.appendChild(cancelButton);


        const removeButton = document.createElement("button");
        removeButton.classList.add("button", "p-big");
        removeButton.type = 'button';
        removeButton.textContent = "Remove";
        if (this.onRemove) {
            removeButton.addEventListener("click", () => {
                if (!confirm("Are you sure you want to delete this entry?")) return;
                this.onRemove?.();
                this.unmount();
            });
        } else {
            removeButton.disabled = true;
        }
        this.formButtons.appendChild(removeButton);

        this.mounted = true;
    }

    protected onUnmount() {
        this.mounted = false;
    }

    public fill(data: Partial<T>): void {
        if (!this.mounted) throw new Error("Cannot fill data on unmounted form");

        const form: HTMLFormElement = this.element! as HTMLFormElement;

        for (const key of Object.keys(this.schema) as (keyof T)[]) {
            const input = form.elements.namedItem(key.toString());

            if (!(input instanceof HTMLInputElement)) {
                continue;
            }

            const value = data[key];

            if (value === undefined || value === null) {
                continue;
            }

            if (input.type === 'number') {
                const num = NumberUtil.setPrecision(Number(value));
                input.value = String(num);
            } else {
                input.value = String(value);
            }
        }
    }

    private createHtmlInput(name: string, config: FormField) {
        const input = document.createElement('input');

        input.type = config.type;
        if (input.type === 'number') {
            input.step = '0.01';
        }
        input.name = name;
        input.required = config.required;
        input.placeholder = (config.label ?? name) + (config.required ? " *" : "");

        return input;
    }
}
