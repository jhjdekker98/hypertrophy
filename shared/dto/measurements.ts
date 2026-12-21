export interface IMeasurements {
    id: number,
    measured_at: string,
    weight_kg: number | null,
    waist_cm: number | null,
    chest_cm: number | null,
    shoulder_cm: number | null,
    neck_cm: number | null,
    hips_cm: number | null,
    upper_arms_cm: number | null,
    lower_arms_cm: number | null,
    upper_legs_cm: number | null,
    lower_legs_cm: number | null,
    body_fat_percentage: number | null,
    body_fat_measurement_type: string | null,
    notes: string | null
}
