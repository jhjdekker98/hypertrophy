import './recipeData.scss';
import { Component } from "@slyce.dev/ridr";
import RecipeDataTemplate from './recipeData.html?raw';
import {RecipeRepository} from "../../../../db/recipeRepo.ts";
import {Recipe} from "../../../../dto/recipe.ts";
import {PaginatedTable} from "../../../shared/paginatedTable/paginatedTable.ts";
import {FoodList, type FoodListEntry} from "../../../shared/foodList/foodList.ts";
import type {RecipeFood} from "../../../../dto/recipeFood.ts";
import type {Food} from "../../../../dto/food.ts";
import {ServingOptionEditor} from "../../../shared/servingOptionEditor/servingOptionEditor.ts";
import type {ServingOptionInput} from "../../../../dto/servingOption.ts";

export class RecipeData extends Component {
    static template = <string>RecipeDataTemplate;
    private recipeForm?: HTMLDivElement;
    private servingOptionEditor?: ServingOptionEditor;
    private recipeFormBody?: HTMLDivElement;
    private recipeFormButtons?: HTMLDivElement;
    private recipeTable?: PaginatedTable<Recipe>;

    protected async onMount() {
        this.recipeForm = this.element!.querySelector("div.form")!;
        this.recipeFormBody = this.recipeForm!.querySelector("div.formBody")!;
        this.recipeFormButtons = this.recipeForm!.querySelector("div.formButtons")!;
        this.element!.querySelector("button#createRecipe")?.addEventListener("click", () => this.createOrEditRecipe());

        this.recipeTable = new PaginatedTable<Recipe>(this.element!, RecipeRepository.getPage, [
            { key: 'name', label: 'Name' },
            { key: 'created_at', label: 'Created' }
        ], (recipe) => this.createOrEditRecipe(recipe));
        await this.recipeTable.mount();
    }

    private async createOrEditRecipe(base: Partial<Recipe> = {}) {
        if (!this.clearForm()) return;

        const recipeTitle = base.name ?? "New Recipe";
        const foodList = new FoodList(this.recipeFormBody!,
            this.mapIngredientsToFoodListEntries(base.ingredients),
            undefined,
            recipeTitle,
            "",
            true,
            false);
        await foodList.mount();
        // TODO: The title of the FoodList being rewritable as an input should probably be supported by the FoodList component,
        //  rather than being hacked in like this. Nevertheless, for now this works, until FoodList gets refactored, at which point
        //  this code should also be refactored.
        foodList.element!.querySelector("h2#foodListTitle")!.outerHTML = `<input id="foodListTitle" value="${recipeTitle}" />`;

        const servingOptions: ServingOptionInput[] =
            base.serving_options?.map(option => ({
                id: option.id,
                option_number: option.option_number,
                option_unit: option.option_unit,
                default_servings_per_option: option.default_servings_per_option
            })) ?? [];

        if (servingOptions.length === 0) {
            servingOptions.push({
                option_number: 1,
                option_unit: 'batch',
                default_servings_per_option: 1
            });
        }

        const recipeName = foodList.element!.querySelector<HTMLInputElement>("input#foodListTitle")!;
        recipeName.addEventListener("change", () => this.recipeForm!.setAttribute("dirty", ""));
        foodList.onAddFood(() => this.recipeForm!.setAttribute("dirty", ""));

        this.servingOptionEditor = new ServingOptionEditor(this.recipeFormBody!, servingOptions);
        await this.servingOptionEditor.mount();

        const submitButton = document.createElement("button");
        submitButton.textContent = "Submit";
        submitButton.classList.add("button", "primary", "p-big");
        submitButton.addEventListener("click", () => this.submitForm(recipeName.value, foodList, base.id, this.servingOptionEditor!.getOptions()));
        this.recipeFormButtons!.appendChild(submitButton);

        const cancelButton = document.createElement("button");
        cancelButton.textContent = "Cancel";
        cancelButton.classList.add("button", "p-big");
        cancelButton.addEventListener("click", () => this.clearForm());
        this.recipeFormButtons!.appendChild(cancelButton);

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove";
        removeButton.classList.add("button", "p-big");
        if (base.id) {
            removeButton.addEventListener("click", () => {
                if (!confirm("Are you sure you want to delete this recipe?")) return;
                RecipeRepository.delete(base.id!);
                this.clearForm();
                this.recipeTable?.refresh();
                this.recipeForm!.hidden = true;
            });
        } else {
            removeButton.disabled = true;
        }
        this.recipeFormButtons!.appendChild(removeButton);
        this.recipeForm!.hidden = false;
    }

    private clearForm(): boolean {
        if (this.recipeForm!.hasAttribute("dirty") && !confirm("Are you sure you want to overwrite the current recipe input?")) {
            return false;
        }
        this.recipeFormBody!.innerHTML = "";
        this.recipeFormButtons!.innerHTML = "";
        this.servingOptionEditor?.unmount();
        this.recipeForm!.removeAttribute("dirty");
        this.recipeForm!.hidden = true;
        return true;
    }

    private submitForm(name: string, foodList: FoodList, id?: number, servingOptions?: ServingOptionInput[]): void {
        let promise;
        if (id) {
            if (!servingOptions) throw new Error("Cannot submit update request for recipe without servingOptions");
            promise = RecipeRepository.update(id, {
                name,
                ingredients: this.mapFoodListEntriesToIngredients(foodList.getEntries()),
                serving_options: servingOptions
            });
        } else {
            promise = RecipeRepository.create({
                name,
                ingredients: this.mapFoodListEntriesToIngredients(foodList.getEntries()),
                serving_options: servingOptions ?? [{
                    option_number: 1,
                    option_unit: "batch",
                    default_servings_per_option: 1
                }]
            });
        }

        promise.then(() => {
            this.recipeForm!.removeAttribute("dirty");
            this.clearForm();
            this.recipeTable?.refresh();
            this.recipeForm!.hidden = true;
        });
    }

    private mapFoodListEntriesToIngredients(foodListEntries: FoodListEntry[]) {
        return foodListEntries.map((fl, idx) => ({
            food_id: (fl.entry as Food).id,
            quantity: fl.quantity,
            position: idx
        }));
    }

    private mapIngredientsToFoodListEntries(ingredients: RecipeFood[] | undefined): FoodListEntry[] {
        if (ingredients === undefined) return [];
        return ingredients.map(i => ({
            type: "recipe",
            entry: i.food,
            quantity: i.quantity,
            servingOption: i.food.serving_options[0], // use option 0 by default, since it should always be present
            servingOptions: i.food.serving_options
        }));
    }
}
