import './mealData.scss';
import { Component } from "@slyce.dev/ridr";
import MealDataTemplate from './mealData.html?raw';
import {MealRepository} from "../../../../db/mealRepo.ts";
import {MealEntry} from "./mealEntry/mealEntry.ts";
import {Meal} from "../../../../dto/meal.ts";

export class MealData extends Component {
    static template = <string>MealDataTemplate;

    protected async onMount() {
        await this.refreshMeals();

        const mealInput = new MealEntry(this.element!, Meal.empty());
        await mealInput.mount();
        mealInput.onSubmit((name: string) => {
            MealRepository.create(name);
            this.refreshMeals();
            mealInput.unmount();
        });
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
}
