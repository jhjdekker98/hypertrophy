import {remove, update} from './repoUtils.ts';
import {Meal} from "../dto/meal.ts";

const PATH = '/api/meals';

export class MealRepository {
    public static async getAll(): Promise<Meal[]> {
        const response = await fetch(PATH, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(
                `Could not fetch meals: ${response.status}`
            );
        }

        return await response.json() as Meal[];
    }

    public static async create(name: string): Promise<{ id: number }> {
        const response = await fetch(PATH, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });

        if (!response.ok) {
            throw new Error(
                `Could not create meal: ${await response.text()}`
            );
        }

        return await response.json() as { id: number };
    }

    public static async update(id: number, meal: Partial<Omit<Meal, 'id'>>): Promise<void> {
        return update(PATH, id, meal);
    }

    public static async delete(id: number): Promise<void> {
        return remove(PATH, id);
    }
}
