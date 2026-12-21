export type FormFieldType = 'text' | 'number' | 'date';

export interface FormField {
    type: FormFieldType;
    required: boolean;
    label?: string;
}

export type FormSchema<T> = Partial<Record<keyof T, FormField>>;
