import { Food } from '../dto/food.ts';
import {getPage, create, update, type RepositoryInput, remove} from './repoUtils.ts';
import type {IFood} from "../../shared/dto/food.ts";
import type {ServingOptionInput} from "../dto/servingOption.ts";

const PATH = '/api/food';

type FoodUpdateInput = Partial<Omit<Food, 'id' | 'created_at' | 'serving_options'>> & { serving_options: ServingOptionInput[] };

export class FoodRepository {
    public static getPage(
        like: string = '',
        start: number = 0,
        pageSize: number = 10
    ) {
        return getPage(PATH, Food.cloneFrom, like, start, pageSize);
    }

    public static create(food: RepositoryInput<Food>) {
        return create(PATH, food);
    }

    public static update(id: number, food: FoodUpdateInput) {
        return update<FoodUpdateInput>(PATH, id, food);
    }

    public static delete(id: number): Promise<void> {
        return remove(PATH, id);
    }

    public static async getByEan(ean: string): Promise<Food> {
        const eanFoodResponse = await fetch(`/api/food/ean/${ean}`, {cache: "no-store"});
        if (!eanFoodResponse.ok) {
            throw new Error(await eanFoodResponse.text());
        }
        return await eanFoodResponse.json();
    }

    public static async getByIds(ids: number[]): Promise<Food[]> {
        if (ids.length === 0) return [];

        const params = new URLSearchParams({
            ids: ids.join(',')
        });

        const response = await fetch(`${PATH}/multi?${params}`, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Could not fetch foods: ${response.status}`);
        }
        const result = await response.json() as IFood[];
        return result.map(Food.cloneFrom);
    }
}
