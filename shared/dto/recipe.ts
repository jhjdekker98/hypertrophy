import type { IRecipeFood } from "./recipeFood.ts";
import type { IRecipeServingOption } from "./servingOption.ts";

export interface IRecipe {
    id: number;
    name: string;
    image: string | null;
    ingredients: IRecipeFood[];
    serving_options: IRecipeServingOption[];
    created_at: string;
}

export interface ICreateRecipe {
    name: IRecipe['name'];
    ingredients: Omit<IRecipeFood, 'recipe_id'>[];
    serving_options: Omit<
        IRecipeServingOption,
        'id' | 'food_id' | 'recipe_id'
    >[];
}

export interface IUpdateRecipe extends ICreateRecipe {
    image?: IRecipe['image'];

    serving_options: (
        Omit<IRecipeServingOption, 'food_id' | 'recipe_id'> |
        Omit<IRecipeServingOption, 'id' | 'food_id' | 'recipe_id'>
    )[];
}
