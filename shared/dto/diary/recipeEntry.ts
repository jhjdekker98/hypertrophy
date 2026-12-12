import type { IDiaryBaseEntry } from "./diaryEntry.ts";

export interface IRecipeEntry extends IDiaryBaseEntry {
    type: 'recipe';
    recipe_id: number;
    recipe_name: string;
}
