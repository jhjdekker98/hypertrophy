import './foodData.scss';
import { Component } from "@slyce.dev/ridr";
import FoodDataTemplate from './foodData.html?raw';
import {FoodRepository} from "../../../../db/foodRepo.ts";
import {DynamicForm} from "../../../shared/dynamicForm/dynamicForm.ts";
import {Food, foodFormSchema} from "../../../../dto/food.ts";
import {PaginatedTable} from "../../../shared/paginatedTable/paginatedTable.ts";
import {FoodScanner} from "../../../shared/barcodeScanner/foodScanner/foodScanner.ts";
import {ServingOptionEditor} from "../../../shared/servingOptionEditor/servingOptionEditor.ts";
import type {ServingOptionInput} from "../../../../dto/servingOption.ts";

export class FoodData extends Component {
    static template = <string>FoodDataTemplate;

    private foodFormParent?: HTMLDivElement;
    private foodForm?: DynamicForm<Food>;
    private servingOptionEditor?: ServingOptionEditor;
    private foodTable?: PaginatedTable<Food>;
    private foodScanner: FoodScanner = new FoodScanner();

    constructor(parent: HTMLElement) {
        super(parent);
        this.foodScanner.onFoodScanned((food: Food) => this.createOrEditFood(food));
    }

    protected async onMount() {
        this.foodFormParent = this.element!.querySelector("div.form")!;
        this.element!.querySelector("button#scanFood")?.addEventListener("click", () => this.foodScanner.startBarcodeScanner(this.element!));
        this.element!.querySelector("button#createFood")?.addEventListener("click", () => this.createOrEditFood());

        this.foodTable = new PaginatedTable<Food>(this.element!, FoodRepository.getPage, [
            { key: 'brand', label: 'Brand' },
            { key: 'description', label: 'Description' },
            { key: 'calories', label: 'Cal' },
            { key: 'protein', label: 'P' },
            { key: 'carbohydrates', label: 'C' },
            { key: 'fat', label: 'F' }
        ], (food) => {
            this.createOrEditFood(food);
        });

        await this.foodTable.mount();
    }

    public async createOrEditFood(base: Partial<Food> = {}) {
        await this.foodForm?.unmount();
        await this.servingOptionEditor?.unmount();

        const foodId = base.id;

        const servingOptions: ServingOptionInput[] =
            base.serving_options?.map(option => ({
                id: option.id,
                option_number: option.option_number,
                option_unit: option.option_unit,
                default_servings_per_option: option.default_servings_per_option
            })) ?? [];

        if (servingOptions.length === 0) {
            servingOptions.push({
                option_number: base.serving_size ?? 100,
                option_unit: base.serving_unit ?? 'g',
                default_servings_per_option: 1
            });
        }

        this.foodForm = new DynamicForm(
            this.foodFormParent!,
            foodFormSchema,
            async (data) => {
                if (foodId !== undefined) {
                    await FoodRepository.update(foodId, {
                        ...data,
                        serving_options: this.servingOptionEditor!.getOptions()
                    });
                } else {
                    await FoodRepository.create(
                        data as Omit<Food, 'id' | 'created_at'>
                    );
                }

                await this.servingOptionEditor?.unmount();
                await this.foodForm?.unmount();
                await this.foodTable?.refresh();
                this.foodFormParent!.hidden = true;
            },
            async () => {
                await this.servingOptionEditor?.unmount();
                this.foodFormParent!.hidden = true;
            },
            async () => {
                await FoodRepository.delete(base.id!);
                await this.servingOptionEditor?.unmount();
                await this.foodForm?.unmount();
                this.foodTable?.refresh();
                this.foodFormParent!.hidden = true;
            }
        );

        await this.foodForm.mount();

        const form = this.element!.querySelector<HTMLFormElement>("form.dynamicForm .dfBody")!;

        this.servingOptionEditor = new ServingOptionEditor(form, servingOptions);
        await this.servingOptionEditor.mount();
        this.servingOptionEditor.element!.style.marginTop = "1em";

        this.foodForm.fill(base);
        this.foodFormParent!.hidden = false;
    }
}
