import './foodList.scss';
import { Component } from "@slyce.dev/ridr";
import FoodListTemplate from './foodList.html?raw';
import { type INutritionInfoLike, NutritionInfo } from "../../../dto/nutritionInfo.ts";
import { FoodListItem } from "./foodListItem/foodListItem.ts";
import { FoodListSearch } from "./foodListSearch/foodListSearch.ts";
import { Food } from "../../../dto/food.ts";
import { Recipe } from "../../../dto/recipe.ts";
import type { IServingOption } from "../../../../shared/dto/servingOption.ts";
import {FoodListInput} from "./foodListInput/foodListInput.ts";
import {NumberUtil} from "../../../util/numberUtil.ts";
import type {ServingOptionInput} from "../../../dto/servingOption.ts";
import type {IMeal} from "../../../../shared/dto/diary/meal.ts";
import {FoodListHeader} from "./foodListHeader/foodListHeader.ts";

export interface FoodListEntry {
    id?: number;
    type: 'food' | 'recipe';
    entry: INutritionInfoLike;
    quantity: number;
    servingOption: IServingOption;
    servingOptions: IServingOption[];
}

export class FoodList extends Component {
    static template = <string>FoodListTemplate;

    private foodListHeader?: FoodListHeader;
    private formBody?: HTMLDivElement;
    private editBody?: HTMLDivElement;

    private input?: FoodListSearch;
    private editInput?: FoodListInput;

    private _onAddFood: (food: Food, servingOption: IServingOption, quantity: number, mealId: number) => void = () => {};
    private _onAddRecipe: (recipe: Recipe, servingOption: IServingOption, quantity: number, mealId: number) => void = () => {};

    private _toAddFood: (food: Food, servingOption: IServingOption, quantity: number, mealId: number) => boolean | Promise<boolean> = () => true;
    private _toAddRecipe: (recipe: Recipe, servingOption: IServingOption, quantity: number, mealId: number) => boolean | Promise<boolean> = () => true;

    private _toUpdateEntry: (entry: FoodListEntry, servingOption: IServingOption, quantity: number) => boolean | Promise<boolean> = () => true;
    private _toDeleteEntry: (entry: FoodListEntry) => boolean | Promise<boolean> = () => true;

    private _onChange: () => void = () => {};

    constructor(
        parent: HTMLElement,
        private readonly entries: FoodListEntry[] = [],
        private readonly meal?: IMeal,
        private readonly heading: string = "Food Log",
        private readonly subtitle: string = "Today",
        private readonly allowFoods = true,
        private readonly allowRecipes = true
    ) {
        super(parent);
    }

    public onAddFood(callback: (food: Food, servingOption: IServingOption, quantity: number, mealId: number) => void): void {
        this._onAddFood = callback;
    }

    public onAddRecipe(callback: (recipe: Recipe, servingOption: IServingOption, quantity: number, mealId: number) => void): void {
        this._onAddRecipe = callback;
    }

    public toAddFood(callback: (food: Food, servingOption: IServingOption, quantity: number, mealId: number) => boolean | Promise<boolean>): void {
        this._toAddFood = callback;
    }

    public toAddRecipe(callback: (recipe: Recipe, servingOption: IServingOption, quantity: number, mealId: number) => boolean | Promise<boolean>): void {
        this._toAddRecipe = callback;
    }

    public toUpdateEntry(callback: (entry: FoodListEntry, servingOption: IServingOption, quantity: number) => boolean | Promise<boolean>): void {
        this._toUpdateEntry = callback;
    }

    public toDeleteEntry(callback: (entry: FoodListEntry) => boolean | Promise<boolean>): void {
        this._toDeleteEntry = callback;
    }

    public onChange(callback: () => void): void {
        this._onChange = callback;
    }

    public setEntries(entries: FoodListEntry[]) {
        this.closeEditForm();

        this.entries.length = 0;
        this.entries.push(...entries);

        this.foodListHeader?.setEntries(this.entries);
        this.updateBody();
        this._onChange();
    }

    public getEntries(): FoodListEntry[] {
        return this.entries.slice(); // clone instead of passing entire array by reference
    }

    protected onMount() {
        this.input = new FoodListSearch(this.element!, this.allowFoods, this.allowRecipes);

        this.input.onAddFood(async (food, servingOption, quantity) => {
            if (!(await this._toAddFood(food, servingOption, quantity, this.mealId))) return;

            this._onAddFood(food, servingOption, quantity, this.mealId);

            this.entries.push({
                type: 'food',
                entry: food,
                quantity,
                servingOption,
                servingOptions: food.serving_options
            });

            this.foodListHeader?.update();
            this.updateBody();
            this._onChange();
        });

        this.input.onAddRecipe(async (recipe, servingOption, quantity) => {
            if (!(await this._toAddRecipe(recipe, servingOption, quantity, this.mealId))) return;

            this._onAddRecipe(recipe, servingOption, quantity, this.mealId);

            this.entries.push({
                type: 'recipe',
                entry: recipe,
                quantity,
                servingOption,
                servingOptions: recipe.serving_options
            });

            this.foodListHeader?.update();
            this.updateBody();
            this._onChange();
        });

        const headerSlot = this.element!.querySelector<HTMLDivElement>(".foodListHead")!;
        this.foodListHeader = new FoodListHeader(headerSlot, this.entries, this.heading, this.subtitle);
        this.formBody = this.element!.querySelector(".foodListBody")!;
        this.editBody = this.element!.querySelector(".foodListEditBody")!;

        this.updateBody();
        this.foodListHeader.mount();
        this.input.mount();
    }

    private getEntryNutrition(entry: FoodListEntry): NutritionInfo {
        const nutrition = entry.entry.asNutritionInfo();

        nutrition.multiply(entry.servingOption.default_servings_per_option);

        return nutrition.multiply(entry.quantity);
    }

    private updateBody() {
        this.formBody!.innerHTML = "";

        this.entries.forEach(entry => {
            const portionSubtitle = this.determinePortionSubtitleFor(entry.servingOption, entry.quantity);

            const listItem = new FoodListItem(
                this.formBody!,
                entry.entry.title(),
                entry.entry.subtitle(entry.quantity),
                this.getEntryNutrition(entry).calories,
                portionSubtitle
            );

            if (entry.id !== undefined) {
                listItem.onClick(() => this.showEditForm(entry));
            }

            listItem.mount();
        });
    }

    private showEditForm(entry: FoodListEntry) {
        if (entry.id === undefined) return;

        this.closeEditForm();

        this.editInput = new FoodListInput(
            this.editBody!,
            entry.entry.title(),
            entry.entry.subtitle(1),
            entry.entry.asNutritionInfo().calories,
            entry.servingOptions,
            {
                quantity: entry.quantity,
                servingOptionId: entry.servingOption.id,
                allowDelete: true
            }
        );

        this.editInput.onSubmit(async (servingOption, quantity) => {
            if (!(await this._toUpdateEntry(entry, servingOption, quantity))) return;

            entry.servingOption = servingOption;
            entry.quantity = quantity;

            this.closeEditForm();
            this.foodListHeader?.update();
            this.updateBody();
            this._onChange();
        });

        this.editInput.onDelete(async () => {
            if (!(await this._toDeleteEntry(entry))) return;

            const index = this.entries.indexOf(entry);
            if (index !== -1) {
                this.entries.splice(index, 1);
            }

            this.closeEditForm();
            this.foodListHeader?.update();
            this.updateBody();
            this._onChange();
        });

        this.editInput.mount();
    }

    private closeEditForm() {
        this.editInput?.unmount();
        this.editInput = undefined;

        if (this.editBody) {
            this.editBody.innerHTML = "";
        }
    }

    private determinePortionSubtitleFor(servingOption: ServingOptionInput, quantity: number): string {
        const count = servingOption.option_number * quantity;
        if (servingOption.option_unit === "kcal" || servingOption.option_unit.length <= 2) {
            return `${count}${servingOption.option_unit}`;
        }

        if (/^.+ \(.+\)$/g.test(servingOption.option_unit)) {
            let unit = servingOption.option_unit.split(" ");
            if (count !== 1) {
                unit[unit.length-2] = this.pluralize(unit[unit.length-2]);
            }
            return `${count} ${unit.join(" ")}`;
        }

        return `${count} ${this.pluralize(servingOption.option_unit)}`;
    }

    private pluralize(unit: string): string {
        if (unit.endsWith("tch") || unit.endsWith("s")) {
            return unit + "es";
        }
        return unit + "s";
    }

    private get mealId(): number {
        return this.meal?.id ?? -1;
    }
}
