import './pageDatabase.scss';
import { Component } from "@slyce.dev/ridr";
import PageDatabaseTemplate from './pageDatabase.html?raw';
import {FoodData} from "./foodData/foodData.ts";
import {RecipeData} from "./recipeData/recipeData.ts";
import type {Food} from "../../../dto/food.ts";
import {Router} from "../../../router/router.ts";
import {MealData} from "./mealData/mealData.ts";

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

        const prefillData = Router.getData<PrefillFoodData>();
        if (prefillData) {
            await foodData.createOrEditFood(prefillData.food);
        }
    }
}
