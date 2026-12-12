interface IServingOptionBase {
    id: number;
    option_number: number;
    option_unit: string;
    default_servings_per_option: number;
}

export interface IFoodServingOption extends IServingOptionBase {
    food_id: number;
    recipe_id: null;
}

export interface IRecipeServingOption extends IServingOptionBase {
    food_id: null;
    recipe_id: number;
}

export type IServingOption = IFoodServingOption | IRecipeServingOption;
