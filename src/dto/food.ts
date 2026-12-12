import { NutritionInfo } from "./nutritionInfo.ts";
import type { FormSchema } from "../util/formSchema.ts";
import type { IFood } from "../../shared/dto/food.ts";
import type { IFoodServingOption } from "../../shared/dto/servingOption.ts";

export class Food extends NutritionInfo implements IFood {
    public id!: number;
    public brand!: string;
    public description!: string;
    public serving_size!: number;
    public serving_unit!: string;
    public serving_options!: IFoodServingOption[];
    public ean!: string | null;
    public created_at!: string;

    constructor(data: IFood) {
        super(data);
        Object.assign(this, data);
    }

    public title(): string {
        return `${this.description}`;
    }

    public subtitle(quantity: number): string {
        return `${this.brand}`;
    }

    public asNutritionInfo(): NutritionInfo {
        return NutritionInfo.cloneFrom(this);
    }

    public static cloneFrom(data: IFood): Food {
        return new Food(data);
    }
}

export const foodFormSchema: FormSchema<Food> = {
    brand: { type: 'text', required: true },
    description: { type: 'text', required: true },
    serving_size: { type: 'number', required: true },
    serving_unit: { type: 'text', required: true },
    calories: { type: 'number', required: true },
    protein: { type: 'number', required: true },
    carbohydrates: { type: 'number', required: true },
    fat: { type: 'number', required: true },
    saturated_fat: { type: 'number', required: false },
    cholesterol: { type: 'number', required: false },
    sodium: { type: 'number', required: false },
    fibers: { type: 'number', required: false },
    sugars: { type: 'number', required: false },
    vit_a: { type: 'number', required: false },
    vit_c: { type: 'number', required: false },
    vit_d: { type: 'number', required: false },
    calcium: { type: 'number', required: false },
    iron: { type: 'number', required: false },
    potassium: { type: 'number', required: false },
    ean: { type: 'text', required: false }
};
