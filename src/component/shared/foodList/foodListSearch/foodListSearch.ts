import './foodListSearch.scss';
import { Component } from "@slyce.dev/ridr";
import foodListSearchTemplate from './foodListSearch.html?raw';
import { FoodRepository } from "../../../../db/foodRepo.ts";
import { Food } from "../../../../dto/food.ts";
import { Recipe } from "../../../../dto/recipe.ts";
import { RecipeRepository } from "../../../../db/recipeRepo.ts";
import { FoodListInput } from "../foodListInput/foodListInput.ts";
import { FoodScanner } from "../../barcodeScanner/foodScanner/foodScanner.ts";
import { Router } from "../../../../router/router.ts";
import { E_ROUTE, ROUTES } from "../../../../router/routes.ts";
import type { PrefillFoodData } from "../../../page/database/pageDatabase.ts";
import type { IServingOption } from "../../../../../shared/dto/servingOption.ts";

export class FoodListSearch extends Component {
    private static readonly DEBOUNCE_TIMEOUT = 50;

    static template = <string>foodListSearchTemplate;

    private entryInput?: HTMLInputElement;
    private scanButton?: HTMLButtonElement;
    private optionList?: HTMLDivElement;
    private inputFormSlot?: HTMLDivElement;
    private inputForm?: FoodListInput;
    private inputTimeout: number | null = null;
    private foodScanner: FoodScanner = new FoodScanner();

    constructor(parent: HTMLElement,
                private readonly allowFoods = true,
                private readonly allowRecipes = true) {
        super(parent);
        this.foodScanner.onFoodScanned((food: Food) => this.handleScannedFood(food));
    }

    private _onAddFood: (food: Food, servingOption: IServingOption, quantity: number) => void = () => {};
    private _onAddRecipe: (recipe: Recipe, servingOption: IServingOption, quantity: number) => void = () => {};

    public onAddFood(callback: (food: Food, servingOption: IServingOption, quantity: number) => void) {
        this._onAddFood = callback;
    }

    public onAddRecipe(callback: (recipe: Recipe, servingOption: IServingOption, quantity: number) => void) {
        this._onAddRecipe = callback;
    }

    protected onMount() {
        this.entryInput = this.element!.querySelector(".foodListSearchMain input")!;
        this.scanButton = this.element!.querySelector(".foodListSearchMain button")!;
        this.optionList = this.element!.querySelector("div#foodListSearchOptionList")!;
        this.inputFormSlot = this.element!.querySelector("div#foodListSearchInputForm")!;

        this.entryInput.addEventListener("input", () => this.entryInputCallback());
        this.entryInput.addEventListener("focus", () => {
            this.showOptionList();
            this.entryInputCallback();
        });
        this.entryInput.addEventListener("focusout", () => {
            window.setTimeout(() => this.hideOptionList(), 100);
        });

        this.scanButton.addEventListener("click", () => this.foodScanner.startBarcodeScanner(this.element!));
    }

    private entryInputCallback(): void {
        if (this.inputTimeout !== null) {
            window.clearTimeout(this.inputTimeout);
        }

        this.inputTimeout = window.setTimeout(async () => {
            this.inputTimeout = null;
            const foods = await this.findFoodsLike(this.entryInput!.value);
            const recipes = await this.findRecipesLike(this.entryInput!.value);
            this.populateOptionList(foods, recipes);
        }, FoodListSearch.DEBOUNCE_TIMEOUT);
    }

    private populateOptionList(foods: Food[], recipes: Recipe[]): void {
        this.optionList!.innerHTML = "";

        const createButton = (id: number, name: string) => {
            const button = document.createElement("button");
            button.textContent = name;
            button.value = id.toString();
            this.optionList!.appendChild(button);
            return button;
        };

        foods.forEach(food => {
            const button = createButton(food.id, `${food.brand} ${food.description}`);
            button.addEventListener("click", () => this.showInputForFood(food));
        });

        const separator = document.createElement("div");
        separator.classList.add("separator");
        this.optionList!.appendChild(separator);

        recipes.forEach(recipe => {
            const button = createButton(recipe.id, recipe.name);
            button.addEventListener("click", () => this.showInputForRecipe(recipe));
        });
    }

    private showOptionList(): void {
        this.optionList!.hidden = false;
    }

    private hideOptionList(): void {
        this.optionList!.hidden = true;
    }

    private showInputForFood(food: Food): void {
        this.inputForm?.unmount();

        if (food.serving_options.length === 0) {
            console.error(`Food ${food.id} has no serving options.`);
            return;
        }

        this.inputForm = new FoodListInput(
            this.inputFormSlot!,
            food.brand,
            food.description,
            food.calories,
            food.serving_options
        );

        this.inputForm.onSubmit((servingOption, quantity) => {
            this._onAddFood(food, servingOption, quantity);
            this.inputForm!.unmount();
            this.entryInput!.value = '';
        });

        this.inputForm.mount();
    }

    private showInputForRecipe(recipe: Recipe): void {
        this.inputForm?.unmount();

        if (recipe.serving_options.length === 0) {
            console.error(`Recipe ${recipe.id} has no serving options.`);
            return;
        }

        this.inputForm = new FoodListInput(
            this.inputFormSlot!,
            recipe.name,
            "Recipe",
            recipe.asNutritionInfo().calories,
            recipe.serving_options
        );

        this.inputForm.onSubmit((servingOption, quantity) => {
            this._onAddRecipe(recipe, servingOption, quantity);
            this.inputForm!.unmount();
            this.entryInput!.value = '';
        });

        this.inputForm.mount();
    }

    private findFoodsLike(like: string): Promise<Food[]> {
        if (!this.allowFoods) return new Promise((resolve) => resolve([]));
        return FoodRepository.getPage(like, 0, 5).then(p => p.data);
    }

    private findRecipesLike(like: string): Promise<Recipe[]> {
        if (!this.allowRecipes) return new Promise((resolve) => resolve([]));
        return RecipeRepository.getPage(like, 0, 5).then(p => p.data);
    }

    private handleScannedFood(food: Food): void {
        const foodIsKnown = !!food.created_at;

        if (foodIsKnown) {
            this.showInputForFood(food);
        } else {
            const prefillData: PrefillFoodData = { type: 'prefill', food };
            Router.navigate(ROUTES.get(E_ROUTE.DATABASE)!.path, true, prefillData);
        }
    }
}
