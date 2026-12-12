import type { IFoodServingOption } from "../../shared/dto/servingOption.ts";

export type ServingOptionInput =
    Pick<IFoodServingOption, 'option_number' | 'option_unit' | 'default_servings_per_option'> &
    Partial<Pick<IFoodServingOption, 'id'>>;
