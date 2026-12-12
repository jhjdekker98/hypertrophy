import type { INutritionInfo } from "./nutritionInfo.ts";
import type {IFoodServingOption} from "./servingOption.ts";

export interface IFood extends INutritionInfo {
    id: number;
    brand: string;
    description: string;
    serving_size: number;
    serving_unit: string;
    serving_options: IFoodServingOption[];
    ean: string | null;
    created_at: string;
}
