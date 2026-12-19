import './mealData.scss';
import { Component } from "@slyce.dev/ridr";
import MealDataTemplate from './mealData.html?raw';
import {MealRepository} from "../../../../db/mealRepo.ts";
import {MealEntry} from "./mealEntry/mealEntry.ts";
import {Meal} from "../../../../dto/meal.ts";

export class MealData extends Component {
    static template = <string>MealDataTemplate;

    private buttonAddMeal?: HTMLButtonElement;

    protected async onMount() {
        await this.refreshMeals();

        this.buttonAddMeal = this.element!.querySelector<HTMLButtonElement>("button#addMeal")!;
        this.buttonAddMeal.addEventListener("click", () => this.showMealInput());
    }

    private async refreshMeals() {
        const mealsParent = this.element!.querySelector<HTMLDivElement>("div.meals")!;
        mealsParent.innerHTML = "";
        const meals = await MealRepository.getAll();
        for (const meal of meals) {
            const e = new MealEntry(mealsParent, meal);
            await e.mount();
        }
    }

    private async showMealInput() {
        if (this.element!.querySelector("#addMealInput")) {
            return;
        }
        this.buttonAddMeal!.hidden = true;

        const mealInput = new MealEntry(this.element!, Meal.empty());
        await mealInput.mount();
        mealInput.element!.id = "addMealInput";
        mealInput.onSubmit((name: string) => {
            MealRepository.create(name);
            this.refreshMeals();
            mealInput.unmount();
            this.buttonAddMeal!.hidden = false;
        });
    }
}
