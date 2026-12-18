import type {IMeal} from "../../shared/dto/diary/meal.ts";
import type {FormSchema} from "../util/formSchema.ts";

export class Meal implements IMeal {
    id!: number;
    name!: string;
    archived!: boolean;

    constructor(data: IMeal) {
        Object.assign(this, data);
    }

    public static cloneFrom(data: IMeal): Meal {
        return new Meal(data);
    }

    public static empty(): Meal {
        return {id: 0, name: "", archived: false};
    }
}

export const mealFormSchema: FormSchema<Meal> = {
    name: { type: 'text', required: true },
    archived: { type: 'number', required: false }
};
