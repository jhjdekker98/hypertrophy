import type {INutritionInfo} from "../../shared/dto/nutritionInfo.ts";

export interface INutritionInfoLike {
    title(): string,
    subtitle(quantity: number): string,
    asNutritionInfo(): NutritionInfo;
}

export class NutritionInfo implements INutritionInfo {
    public calories!: number;
    public protein!: number;
    public carbohydrates!: number;
    public fat!: number;
    public saturated_fat!: number | null;
    public cholesterol!: number | null;
    public sodium!: number | null;
    public fibers!: number | null;
    public sugars!: number | null;
    public vit_a!: number | null;
    public vit_c!: number | null;
    public vit_d!: number | null;
    public calcium!: number | null;
    public iron!: number | null;
    public potassium!: number | null;

    constructor(data: INutritionInfo) {
        Object.assign(this, data);
    }

    public add(addition: INutritionInfo): this {
        this.calories += addition.calories;
        this.protein += addition.protein;
        this.carbohydrates += addition.carbohydrates;
        this.fat += addition.fat;
        this.saturated_fat = this.nullableAdd(this.saturated_fat, addition.saturated_fat);
        this.cholesterol = this.nullableAdd(this.cholesterol, addition.cholesterol);
        this.sodium = this.nullableAdd(this.sodium, addition.sodium);
        this.fibers = this.nullableAdd(this.fibers, addition.fibers);
        this.sugars = this.nullableAdd(this.sugars, addition.sugars);
        this.vit_a = this.nullableAdd(this.vit_a, addition.vit_a);
        this.vit_c = this.nullableAdd(this.vit_c, addition.vit_c);
        this.vit_d = this.nullableAdd(this.vit_d, addition.vit_d);
        this.calcium = this.nullableAdd(this.calcium, addition.calcium);
        this.iron = this.nullableAdd(this.iron, addition.iron);
        this.potassium = this.nullableAdd(this.potassium, addition.potassium);

        return this;
    }

    public multiply(multiplier: number): this {
        this.calories *= multiplier;
        this.protein *= multiplier;
        this.carbohydrates *= multiplier;
        this.fat *= multiplier;
        if (this.saturated_fat != null) this.saturated_fat *= multiplier;
        if (this.cholesterol != null) this.cholesterol *= multiplier;
        if (this.sodium != null) this.sodium *= multiplier;
        if (this.fibers != null) this.fibers *= multiplier;
        if (this.sugars != null) this.sugars *= multiplier;
        if (this.vit_a != null) this.vit_a *= multiplier;
        if (this.vit_c != null) this.vit_c *= multiplier;
        if (this.vit_d != null) this.vit_d *= multiplier;
        if (this.calcium != null) this.calcium *= multiplier;
        if (this.iron != null) this.iron *= multiplier;
        if (this.potassium != null) this.potassium *= multiplier;

        return this;
    }

    public static cloneFrom(data: INutritionInfo): NutritionInfo {
        return new NutritionInfo(data);
    }

    public static empty(): NutritionInfo {
        return NutritionInfo.cloneFrom({
            calories: 0,
            protein: 0,
            carbohydrates: 0,
            fat: 0,
            saturated_fat: null,
            cholesterol: null,
            sodium: null,
            fibers: null,
            sugars: null,
            vit_a: null,
            vit_c: null,
            vit_d: null,
            calcium: null,
            iron: null,
            potassium: null
        });
    }

    private nullableAdd(a: number | null, b: number | null): number | null {
        if (a === null && b === null) return null;
        return (a ?? 0) + (b ?? 0);
    }
}
