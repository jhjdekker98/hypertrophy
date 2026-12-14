import type { IMeal } from "../../shared/dto/diary/meal.ts";

const PATH = '/api/meals';

export class MealRepository {
    public static async getAll(): Promise<IMeal[]> {
        const response = await fetch(PATH, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(
                `Could not fetch meals: ${response.status}`
            );
        }

        return await response.json() as IMeal[];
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

    public static async update(id: number, meal: Partial<Omit<IMeal, 'id'>>): Promise<IMeal> {
        const path = `${PATH}/${id}`;

        const response = await fetch(path, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(meal)
        });

        if (!response.ok) {
            throw new Error(
                `Could not update meal: ${await response.text()}`
            );
        }

        return await response.json() as IMeal;
    }

    public static async delete(id: number): Promise<void> {
        const path = `${PATH}/${id}`;

        const response = await fetch(path, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(
                `Could not delete meal: ${await response.text()}`
            );
        }
    }
}
