import type {IDiaryEntry} from "../../shared/dto/diary/diaryEntry.ts";
import type {ICreateFoodEntry} from "../../shared/dto/diary/createFoodEntry.ts";
import type {ICreateRecipeEntry} from "../../shared/dto/diary/createRecipeEntry.ts";
import type {IUpdateDiaryEntry} from "../../shared/dto/diary/updateDiaryEntry.ts";

const PATH = '/api/diary';

export class DiaryRepository {
    public static async getByDate(date: string, meal_id?: number): Promise<IDiaryEntry[]> {
        const params = new URLSearchParams({date});
        if (meal_id !== undefined) {
            params.set('meal_id', meal_id.toString());
        }

        const path = `${PATH}?${params.toString()}`;

        const response = await fetch(path, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(
                `Could not fetch diary entries from ${path}: ${response.status}`
            );
        }

        return await response.json() as IDiaryEntry[];
    }

    public static async createFoodEntry(entry: ICreateFoodEntry): Promise<IDiaryEntry> {
        const path = `${PATH}/food`;

        const response = await fetch(path, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(entry)
        });

        if (!response.ok) {
            throw new Error(
                `Could not create food entry: ${await response.text()}`
            );
        }

        return await response.json() as IDiaryEntry;
    }

    public static async createRecipeEntry(entry: ICreateRecipeEntry): Promise<IDiaryEntry> {
        const path = `${PATH}/recipe`;

        const response = await fetch(path, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(entry)
        });

        if (!response.ok) {
            throw new Error(
                `Could not create recipe entry: ${await response.text()}`
            );
        }

        return await response.json() as IDiaryEntry;
    }

    public static async updateEntry(
        type: 'food' | 'recipe',
        id: number,
        entry: IUpdateDiaryEntry
    ): Promise<IDiaryEntry> {
        const path = `${PATH}/${type}/${id}`;

        const response = await fetch(path, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(entry)
        });

        if (!response.ok) {
            throw new Error(
                `Could not update diary entry: ${await response.text()}`
            );
        }

        return await response.json() as IDiaryEntry;
    }

    public static async deleteEntry(
        type: 'food' | 'recipe',
        id: number
    ): Promise<void> {
        const path = `${PATH}/${type}/${id}`;

        const response = await fetch(path, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(
                `Could not delete diary entry: ${await response.text()}`
            );
        }
    }
}
