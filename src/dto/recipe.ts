import type { IRecipe } from "../../shared/dto/recipe.ts";
import { type INutritionInfoLike, NutritionInfo } from "./nutritionInfo.ts";
import type { RecipeFood } from "./recipeFood.ts";
import type { Food } from "./food.ts";
import type { IRecipeServingOption } from "../../shared/dto/servingOption.ts";

export interface IRecipeModel extends Omit<IRecipe, 'ingredients'> {
    ingredients: RecipeFood[];
}

export class Recipe implements IRecipeModel, INutritionInfoLike {
    public id!: number;
    public name!: string;
    public image!: string | null;
    public ingredients!: RecipeFood[];
    public serving_options!: IRecipeServingOption[];
    public created_at!: string;

    constructor(data: IRecipeModel) {
        Object.assign(this, data);
    }

    public title(): string {
        return this.name;
    }

    public subtitle(quantity: number): string {
        return `${quantity} batch(es)`;
    }

    public asNutritionInfo(): NutritionInfo {
        const result = NutritionInfo.empty();

        this.ingredients.forEach(i => {
            result.add(i.food.asNutritionInfo().multiply(i.quantity));
        });

        return result;
    }

    public static cloneFromDto(data: IRecipe, foods: Food[]): Recipe {
        const foodMap = new Map(foods.map(food => [food.id, food]));

        const ingredients = data.ingredients.map(ingredient => {
            const food = foodMap.get(ingredient.food_id);

            if (!food) {
                throw new Error(`Food ${ingredient.food_id} not found`);
            }

            return {
                recipe_id: ingredient.recipe_id,
                food,
                quantity: ingredient.quantity,
                position: ingredient.position
            };
        });

        return new Recipe({
            ...data,
            ingredients
        });
    }

    public static cloneFrom(data: IRecipeModel): Recipe {
        return new Recipe(data);
    }
}
