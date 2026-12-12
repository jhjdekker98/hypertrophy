const API_BASE_URL = 'https://world.openfoodfacts.org/api/v3/product';
const USER_AGENT = 'Hypertrophy/1.0 (contact@slyce.dev)';

interface OpenFoodFactsNutrient {
    value?: number;
    unit?: string;
}

interface OpenFoodFactsProduct {
    code?: string;
    product_name?: string;
    brands?: string;
    quantity?: string;
    serving_size?: string;
    product_quantity?: number;
    product_quantity_unit?: string;

    nutriments?: Record<string, number | undefined>;
    nutrition?: {
        aggregated_set?: {
            per?: string;
            nutrients?: Record<string, OpenFoodFactsNutrient>;
        };
    };
}

interface OpenFoodFactsResponse {
    status?: string;
    product?: OpenFoodFactsProduct;
}

// A separate import type is intentional: OFF data can be incomplete.
export interface FoodImport {
    brand: string;
    description: string;
    ean: string;

    // Imported nutrition values are per 100 g.
    serving_size: number;
    serving_unit: string;

    calories: number | null;
    protein: number | null;
    carbohydrates: number | null;
    fat: number | null;

    saturated_fat: number | null;
    cholesterol: number | null;
    sodium: number | null;
    fibers: number | null;
    sugars: number | null;

    vit_a: number | null;
    vit_c: number | null;
    vit_d: number | null;
    calcium: number | null;
    iron: number | null;
    potassium: number | null;
}

function getNutrient(
    product: OpenFoodFactsProduct,
    name: string
): number | null {
    // First, check the flat nutriments representation.
    const flatValue =
        product.nutriments?.[`${name}_100g`] ??
        product.nutriments?.[name];

    if (typeof flatValue === 'number' && Number.isFinite(flatValue)) {
        return flatValue;
    }

    // Fall back to the structured v3 nutrition representation.
    const nutrition = product.nutrition?.aggregated_set;

    if (nutrition?.per !== '100g') {
        return null;
    }

    const structuredValue = nutrition.nutrients?.[name]?.value;

    return typeof structuredValue === 'number' &&
    Number.isFinite(structuredValue)
        ? structuredValue
        : null;
}

function nullableMultiply(a: number|null, b: number) {
    if (a === null) return null;
    return a*b;
}

function mapProduct(product: OpenFoodFactsProduct): FoodImport {
    const result: FoodImport = {
        brand: product.brands ?? '',
        description: product.product_name ?? '',
        ean: product.code ?? '',

        serving_size: 100,
        serving_unit: 'g',

        calories: getNutrient(product, 'energy-kcal'),
        protein: getNutrient(product, 'proteins'),
        carbohydrates: getNutrient(product, 'carbohydrates'),
        fat: getNutrient(product, 'fat'),

        saturated_fat: getNutrient(product, 'saturated-fat'),
        cholesterol: nullableMultiply(getNutrient(product, 'cholesterol'), 1000),
        sodium: nullableMultiply(getNutrient(product, 'sodium'), 1000),
        fibers: getNutrient(product, 'fiber'),
        sugars: getNutrient(product, 'sugars'),

        vit_a: getNutrient(product, 'vitamin-a'),
        vit_c: getNutrient(product, 'vitamin-c'),
        vit_d: getNutrient(product, 'vitamin-d'),
        calcium: getNutrient(product, 'calcium'),
        iron: getNutrient(product, 'iron'),
        potassium: nullableMultiply(getNutrient(product, 'potassium'), 1000)
    };

    return result;
}

export class OpenFoodFacts {
    public static async getByEAN(ean: string): Promise<FoodImport | null> {
        if (!/^(?:\d{8}|\d{13})$/.test(ean)) {
            throw new Error('Invalid EAN. Expected an 8- or 13-digit barcode.');
        }

        const fields = [
            'code',
            'product_name',
            'brands',
            'quantity',
            'serving_size',
            'product_quantity',
            'product_quantity_unit',
            'nutriments',
            'nutrition'
        ].join(',');

        const url = `${API_BASE_URL}/${encodeURIComponent(ean)}?fields=${fields}`;

        const response = await fetch(url, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'application/json'
            },
            signal: AbortSignal.timeout(10_000)
        });

        if (response.status === 404) {
            return null;
        }

        if (!response.ok) {
            throw new Error(`Open Food Facts returned HTTP ${response.status}`);
        }

        const data = await response.json() as OpenFoodFactsResponse;

        if (!data.product) {
            return null;
        }

        return mapProduct(data.product);
    }
}