import type { INutritionInfo } from "../nutritionInfo.ts";
import type { IFoodEntry } from "./foodEntry.ts";
import type { IRecipeEntry } from "./recipeEntry.ts";

export interface IDiaryBaseEntry extends INutritionInfo {
    id: number;
    serving_option_id: number;
    meal_id: number;
    logged_at: string;
    quantity: number;
    serving_option_number: number;
    serving_option_unit: string;
}

export type IDiaryEntry = IFoodEntry | IRecipeEntry;
