
import './pageDiary.scss';
import { Component } from "@slyce.dev/ridr";
import PageDiaryTemplate from './pageDiary.html?raw';
import { FoodList, type FoodListEntry } from "../../shared/foodList/foodList.ts";
import { FoodRepository } from "../../../db/foodRepo.ts";
import { RecipeRepository } from "../../../db/recipeRepo.ts";
import { DiaryRepository } from "../../../db/diaryRepo.ts";
import { DateSelector } from "../../shared/dateSelector/dateSelector.ts";
import type { IFoodEntry } from "../../../../shared/dto/diary/foodEntry.ts";
import type { IRecipeEntry } from "../../../../shared/dto/diary/recipeEntry.ts";
import {MealRepository} from "../../../db/mealRepo.ts";
import {FoodListHeader} from "../../shared/foodList/foodListHeader/foodListHeader.ts";
import {DateUtil} from "../../../../shared/util/dateUtil.ts";

export class PageDiary extends Component {
    private static readonly MILLIS_PER_DAY = 86400000;

    static template = <string>PageDiaryTemplate;

    private today: string = DateUtil.toDateString();
    private header?: FoodListHeader;
    private foodLists: Map<number, FoodList> = new Map<number, FoodList>();

    protected async onMount() {
        const headerSlot = this.element!.querySelector<HTMLDivElement>("div.diaryHeader")!;

        // Initialize date selector
        const dateInput: DateSelector = new DateSelector(headerSlot, this.today);
        dateInput.onSetDate((date) => this.setDate(date));
        await dateInput.mount();

        // Initialize header
        this.header = new FoodListHeader(headerSlot, [], this.getDateStringFor(this.today), "");
        this.header.mount();

        // Initialize and mount Food Lists for today
        const meals = await MealRepository.getAll();
        for (const meal of meals) {
            const diaryEntries = await this.getFoodListEntries(this.today, meal.id);
            const foodList = new FoodList(
                this.element!,
                diaryEntries,
                meal,
                meal.name,
                ""
            );

            foodList.onChange(() => this.updateHeader());

            foodList.toAddFood(async (food, servingOption, quantity, meal_id) =>
                DiaryRepository.createFoodEntry({
                    serving_option_id: servingOption.id,
                    meal_id,
                    quantity,
                    logged_at: dateInput.getDate()
                })
                    .then(() => true)
                    .catch(() => false)
            );

            foodList.toAddRecipe(async (recipe, servingOption, quantity, meal_id) =>
                DiaryRepository.createRecipeEntry({
                    serving_option_id: servingOption.id,
                    meal_id,
                    quantity,
                    logged_at: dateInput.getDate()
                })
                    .then(() => true)
                    .catch(() => false)
            );

            foodList.toUpdateEntry(async (entry, servingOption, quantity) =>
                DiaryRepository.updateEntry(entry.type, entry.id!, {
                    serving_option_id: servingOption.id,
                    quantity
                })
                    .then(() => true)
                    .catch(() => false)
            );

            foodList.toDeleteEntry(async (entry) =>
                DiaryRepository.deleteEntry(entry.type, entry.id!)
                    .then(() => true)
                    .catch(() => false)
            );

            this.foodLists.set(meal.id, foodList);
            foodList.mount();
        }

        this.updateHeader();
    }

    private async getFoodListEntries(date: string, mealId: number): Promise<FoodListEntry[]> {
        const diaryEntries = await DiaryRepository.getByDate(date, mealId);

        // Fetch all referenced foods in one request
        const foodIds = [
            ...new Set(
                diaryEntries
                    .filter((entry): entry is IFoodEntry => entry.type === 'food')
                    .map(entry => entry.food_id)
            )
        ];

        const foods = await FoodRepository.getByIds(foodIds);
        const foodsById = new Map(foods.map(food => [food.id, food]));

        // Fetch each distinct recipe once
        const recipeIds = [
            ...new Set(
                diaryEntries
                    .filter((entry): entry is IRecipeEntry => entry.type === 'recipe')
                    .map(entry => entry.recipe_id)
            )
        ];

        const recipes = await Promise.all(
            recipeIds.map(id => RecipeRepository.getById(id))
        );

        const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));

        // Combine diary entries with their parent definitions
        return diaryEntries.map(diaryEntry => {
            if (diaryEntry.type === 'food') {
                const food = foodsById.get(diaryEntry.food_id);

                if (!food) {
                    throw new Error(`Food ${diaryEntry.food_id} not found`);
                }

                const servingOption = food.serving_options.find(
                    option => option.id === diaryEntry.serving_option_id
                );

                if (!servingOption) {
                    throw new Error(
                        `Serving option ${diaryEntry.serving_option_id} not found for food ${food.id}`
                    );
                }

                return {
                    id: diaryEntry.id,
                    type: 'food' as const,
                    entry: food,
                    quantity: diaryEntry.quantity,
                    servingOption,
                    servingOptions: food.serving_options
                };
            }

            const recipe = recipesById.get(diaryEntry.recipe_id);

            if (!recipe) {
                throw new Error(`Recipe ${diaryEntry.recipe_id} not found`);
            }

            const servingOption = recipe.serving_options.find(
                option => option.id === diaryEntry.serving_option_id
            );

            if (!servingOption) {
                throw new Error(
                    `Serving option ${diaryEntry.serving_option_id} not found for recipe ${recipe.id}`
                );
            }

            return {
                id: diaryEntry.id,
                type: 'recipe' as const,
                entry: recipe,
                quantity: diaryEntry.quantity,
                servingOption,
                servingOptions: recipe.serving_options
            };
        });
    }

    private async setDate(date: string): Promise<void> {
        this.header?.setHeading(this.getDateStringFor(date));

        for (const [mealId, foodList] of this.foodLists.entries()) {
            const diaryEntries = await this.getFoodListEntries(date, mealId);
            foodList.setEntries(diaryEntries);
        }
    }

    private updateHeader() {
        const allEntries: FoodListEntry[] = [];
        for (const foodList of this.foodLists.values()) {
            allEntries.push(...foodList.getEntries());
        }
        this.header?.setEntries(allEntries);
    }

    private getDateStringFor(date: string): string {
        const timeDiff = new Date(date).getTime() - new Date(this.today).getTime();
        const daysDiff = timeDiff / PageDiary.MILLIS_PER_DAY;

        switch (daysDiff) {
            case -1:
                return "Yesterday";
            case 0:
                return "Today";
            case 1:
                return "Tomorrow";
            default:
                return date;
        }
    }
}
