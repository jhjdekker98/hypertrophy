import { Recipe } from '../dto/recipe.ts';
import {create, update, type RepositoryInput, remove} from './repoUtils.ts';
import type {ICreateRecipe, IRecipe, IUpdateRecipe} from "../../shared/dto/recipe.ts";
import {FoodRepository} from "./foodRepo.ts";
import type {Page} from "../../shared/dto/page.ts";
import type {ServingOptionInput} from "../dto/servingOption.ts";

const PATH = '/api/recipe';

export class RecipeRepository {
    public static async getPage(
        like: string = '',
        start: number = 0,
        pageSize: number = 10
    ): Promise<Page<Recipe>> {
        const params = new URLSearchParams({
            like,
            start: String(start),
            pageSize: String(pageSize)
        });

        const response = await fetch(`${PATH}?${params}`, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(`Could not fetch recipes: ${response.status}`);
        }

        const result = await response.json() as Page<IRecipe>;

        // TODO: Replace underlying with call(s) to hydrate
        // Collect unique food IDs across all recipes on this page.
        const ingredientIds = [
            ...new Set(
                result.data.flatMap(recipe =>
                    recipe.ingredients.map(ingredient => ingredient.food_id)
                )
            )
        ];

        // Fetch all required foods in one request.
        const foods = await FoodRepository.getByIds(ingredientIds);

        // Hydrate each recipe with its corresponding Food instances.
        return {
            ...result,
            data: result.data.map(recipe =>
                Recipe.cloneFromDto(recipe, foods)
            )
        };
    }

    public static async getById(id: number): Promise<Recipe> {
        const response = await fetch(`${PATH}/${id}`, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(`Could not fetch recipe: ${response.status}`);
        }

        const recipe = await response.json() as IRecipe;

        return this.hydrate(recipe);
    }

    public static create(recipe: ICreateRecipe) {
        return create(PATH, recipe);
    }

    public static update(id: number, recipe: IUpdateRecipe) {
        return update<IUpdateRecipe>(PATH, id, recipe);
    }

    public static delete(id: number): Promise<void> {
        return remove(PATH, id);
    }


    private static async hydrate(recipe: IRecipe): Promise<Recipe> {
        const foodIds = recipe.ingredients.map(
            ingredient => ingredient.food_id
        );

        const foods = await FoodRepository.getByIds(foodIds);

        return Recipe.cloneFromDto(recipe, foods);
    }
}
