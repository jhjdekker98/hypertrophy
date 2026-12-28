import './pageDatabase.scss';
import { Component } from "@slyce.dev/ridr";
import PageDatabaseTemplate from './pageDatabase.html?raw';
import {FoodData} from "./foodData/foodData.ts";
import {RecipeData} from "./recipeData/recipeData.ts";
import type {Food} from "../../../dto/food.ts";
import {Router} from "../../../router/router.ts";
import {MealData} from "./mealData/mealData.ts";

type Tab = 'food' | 'recipes' | 'meals' | 'workouts'

export interface PrefillFoodData {
    type: 'prefill';
    food: Food;
}

export class PageDatabase extends Component {
    static template = <string>PageDatabaseTemplate;

    protected async onMount() {
        const foodDataSlot = this.element!.querySelector<HTMLElement>("food-data")!;
        const foodData = new FoodData(foodDataSlot);
        await foodData.mount();

        const recipeDataSlot = this.element!.querySelector<HTMLElement>("recipe-data")!;
        const recipeData = new RecipeData(recipeDataSlot);
        await recipeData.mount();

        const mealDataSlot = this.element!.querySelector<HTMLElement>("meal-data")!;
        const mealData = new MealData(mealDataSlot);
        await mealData.mount();

        const buttonFood = this.element!.querySelector<HTMLButtonElement>("button#btnFood")!;
        buttonFood.addEventListener("click", () => this.setActiveTab("food"));

        const buttonRecipes = this.element!.querySelector<HTMLButtonElement>("button#btnRecipes")!;
        buttonRecipes.addEventListener("click", () => this.setActiveTab("recipes"));

        const buttonMeals = this.element!.querySelector<HTMLButtonElement>("button#btnMeals")!;
        buttonMeals.addEventListener("click", () => this.setActiveTab("meals"));

        const buttonWorkouts = this.element!.querySelector<HTMLButtonElement>("button#btnWorkouts")!;
        buttonWorkouts.addEventListener("click", () => this.setActiveTab("workouts"));


        const prefillData = Router.getData<PrefillFoodData>();
        if (prefillData) {
            await foodData.createOrEditFood(prefillData.food);
        }
    }

    private setActiveTab(tab: Tab) {
        const tabName = tab.substring(0, 1).toUpperCase() + tab.substring(1);
        const buttonElem = this.element!.querySelector(`button#btn${tabName}`);
        const tabElem = this.element!.querySelector<HTMLDivElement>(`.tab.tab${tabName}`);

        if (!tabElem) throw new Error(`Could not find tab with name ${tabName}`);
        if (!buttonElem) throw new Error(`Could not find button for tab with name ${tabName}`);

        this.element!.querySelectorAll<HTMLDivElement>(".tab").forEach(e => e.hidden = true);
        tabElem.hidden = false;

        this.element!.querySelectorAll<HTMLDivElement>(".tabs button").forEach(e => e.classList.remove("primary"));
        buttonElem.classList.add("primary");
    }
}
