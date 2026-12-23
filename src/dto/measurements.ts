import type {IMeasurements} from "../../shared/dto/measurements.ts";
import type {FormSchema} from "../util/formSchema.ts";
import {DateUtil} from "../../shared/util/dateUtil.ts";

export class Measurements implements IMeasurements {
    id: number;
    measured_at: string;
    weight_kg: number | null;
    waist_cm: number | null;
    chest_cm: number | null;
    shoulder_cm: number | null;
    neck_cm: number | null;
    hips_cm: number | null;
    upper_arms_cm: number | null;
    lower_arms_cm: number | null;
    upper_legs_cm: number | null;
    lower_legs_cm: number | null;
    body_fat_percentage: number | null;
    body_fat_measurement_type: string | null;
    notes: string | null;

    constructor(id: number,
                measured_at: string,
                weight_kg?: number,
                waist_cm?: number,
                chest_cm?: number,
                shoulder_cm?: number,
                neck_cm?: number,
                hips_cm?: number,
                upper_arms_cm?: number,
                lower_arms_cm?: number,
                upper_legs_cm?: number,
                lower_legs_cm?: number,
                body_fat_percentage?: number,
                body_fat_measurement_type?: string,
                notes?: string) {
        this.id = id;
        this.measured_at = measured_at;
        this.weight_kg = weight_kg ?? null;
        this.waist_cm = waist_cm ?? null;
        this.chest_cm = chest_cm ?? null;
        this.shoulder_cm = shoulder_cm ?? null;
        this.neck_cm = neck_cm ?? null;
        this.hips_cm = hips_cm ?? null;
        this.upper_arms_cm = upper_arms_cm ?? null;
        this.lower_arms_cm = lower_arms_cm ?? null;
        this.upper_legs_cm = upper_legs_cm ?? null;
        this.lower_legs_cm = lower_legs_cm ?? null;
        this.body_fat_percentage = body_fat_percentage ?? null;
        this.body_fat_measurement_type = body_fat_measurement_type ?? null;
        this.notes = notes ?? null;
    }

    public static minimal(id: number, measured_at: string): Measurements {
        return {
            id,
            measured_at,
            body_fat_measurement_type: null,
            body_fat_percentage: null,
            chest_cm: null,
            hips_cm: null,
            lower_arms_cm: null,
            lower_legs_cm: null,
            neck_cm: null,
            notes: null,
            shoulder_cm: null,
            upper_arms_cm: null,
            upper_legs_cm: null,
            waist_cm: null,
            weight_kg: null,
        };
    }

    public static from(partial: Partial<IMeasurements>): Measurements {
        return {
            ...this.minimal(-1, DateUtil.toDateString()),
            ...partial
        };
    }
}

export const measurementFormSchema: FormSchema<Measurements> = {
    id: { type: 'hidden', required: false },
    measured_at: { type: 'date', required: true },
    weight_kg: { type: 'number', required: false },
    waist_cm: { type: 'number', required: false },
    chest_cm: { type: 'number', required: false },
    shoulder_cm: { type: 'number', required: false },
    neck_cm: { type: 'number', required: false },
    hips_cm: { type: 'number', required: false },
    upper_arms_cm: { type: 'number', required: false },
    lower_arms_cm: { type: 'number', required: false },
    upper_legs_cm: { type: 'number', required: false },
    lower_legs_cm: { type: 'number', required: false },
    body_fat_percentage: { type: 'number', required: false },
    body_fat_measurement_type: { type: 'text', required: false },
    notes: { type: 'text', required: false }
}
