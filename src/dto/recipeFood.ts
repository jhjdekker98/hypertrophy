import {Food} from "./food.ts";

export interface RecipeFood {
    recipe_id: number;
    food: Food;
    quantity: number;
    position: number;
}
