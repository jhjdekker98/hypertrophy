export type FormFieldType = 'text' | 'number';

export interface FormField {
    type: FormFieldType;
    required: boolean;
    label?: string;
}

export type FormSchema<T> = Partial<Record<keyof T, FormField>>;
