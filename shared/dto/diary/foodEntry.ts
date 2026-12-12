import type { IDiaryBaseEntry } from "./diaryEntry.ts";

export interface IFoodEntry extends IDiaryBaseEntry {
    type: 'food';
    food_id: number;
    food_brand: string;
    food_description: string;
}
