import { Router } from 'express';
import db from '../database';
import type { IFood } from '../../shared/dto/food';
import type { IFoodServingOption } from '../../shared/dto/servingOption';
import { OpenFoodFacts } from '../services/openFoodFacts';
import type { Page } from '../../shared/dto/page';
import { MAX_PAGE_SIZE } from '../constants';
import {ServingOptionInput} from "../../src/dto/servingOption";

const router = Router();

type FoodRow = Omit<IFood, 'serving_options'>;
type FoodInput = Omit<IFood, 'id' | 'created_at' | 'serving_options'>;
type FoodUpdateInput = FoodInput & { serving_options: ServingOptionInput[] };

/**
 * Retrieves foods together with their serving options.
 *
 * The IDs determine the order of the returned foods.
 */
function getFoodsByIds(ids: number[]): IFood[] {
    if (ids.length === 0) {
        return [];
    }

    const placeholders = ids.map(() => '?').join(', ');

    const foods = db.prepare(`
        SELECT *
        FROM foods
        WHERE id IN (${placeholders})
    `).all(...ids) as FoodRow[];

    const servingOptions = db.prepare(`
        SELECT
            id,
            food_id,
            recipe_id,
            option_number,
            option_unit,
            default_servings_per_option
        FROM serving_options
        WHERE food_id IN (${placeholders})
        ORDER BY food_id, id
    `).all(...ids) as IFoodServingOption[];

    const optionsByFood = new Map<number, IFoodServingOption[]>();

    for (const option of servingOptions) {
        const options = optionsByFood.get(option.food_id) ?? [];
        options.push(option);
        optionsByFood.set(option.food_id, options);
    }

    const foodsById = new Map(foods.map(food => [food.id, food]));

    return ids
        .map(id => {
            const food = foodsById.get(id);

            if (!food) {
                return undefined;
            }

            return {
                ...food,
                serving_options: optionsByFood.get(id) ?? []
            };
        })
        .filter((food): food is IFood => food !== undefined);
}

router.get('/', (req, res) => {
    const like = String(req.query.like ?? '');
    const pattern = `%${like.replace(/[\\%_]/g, '\\$&')}%`;

    const start = Math.max(0, Number(req.query.start) || 0);
    const limit = Math.min(
        MAX_PAGE_SIZE,
        Math.max(1, Number(req.query.pageSize) || MAX_PAGE_SIZE)
    );

    const ids = db.prepare(`
        SELECT id
        FROM foods
        WHERE brand LIKE @like ESCAPE '\\'
           OR description LIKE @like ESCAPE '\\'
        ORDER BY brand, description
        LIMIT @limit OFFSET @offset
    `).all({
        like: pattern,
        limit,
        offset: start
    }) as { id: number }[];

    const foods = getFoodsByIds(ids.map(food => food.id));

    const count = db.prepare(`
        SELECT COUNT(*) AS total
        FROM foods
        WHERE brand LIKE @like ESCAPE '\\'
           OR description LIKE @like ESCAPE '\\'
    `).get({
        like: pattern
    }) as { total: number };

    const result: Page<IFood> = {
        data: foods,
        total: count.total,
        pageSize: foods.length,
        maxSize: MAX_PAGE_SIZE,
        start
    };

    res.json(result);
});

router.post('/', (req, res) => {
    const food = req.body as FoodInput;

    // Create the food and its default serving option together.
    const createFood = db.transaction((food: FoodInput) => {
        const result = db.prepare(`
            INSERT INTO foods (
                brand,
                description,
                serving_size,
                serving_unit,
                calories,
                protein,
                carbohydrates,
                fat,
                saturated_fat,
                cholesterol,
                sodium,
                fibers,
                sugars,
                vit_a,
                vit_c,
                vit_d,
                calcium,
                iron,
                potassium,
                ean
            )
            VALUES (
                @brand,
                @description,
                @serving_size,
                @serving_unit,
                @calories,
                @protein,
                @carbohydrates,
                @fat,
                @saturated_fat,
                @cholesterol,
                @sodium,
                @fibers,
                @sugars,
                @vit_a,
                @vit_c,
                @vit_d,
                @calcium,
                @iron,
                @potassium,
                @ean
            )
        `).run({
            ...food,
            saturated_fat: food.saturated_fat ?? null,
            cholesterol: food.cholesterol ?? null,
            sodium: food.sodium ?? null,
            fibers: food.fibers ?? null,
            sugars: food.sugars ?? null,
            vit_a: food.vit_a ?? null,
            vit_c: food.vit_c ?? null,
            vit_d: food.vit_d ?? null,
            calcium: food.calcium ?? null,
            iron: food.iron ?? null,
            potassium: food.potassium ?? null,
            ean: food.ean ?? null
        });

        const id = Number(result.lastInsertRowid);

        db.prepare(`
            INSERT INTO serving_options (
                food_id,
                option_number,
                option_unit,
                default_servings_per_option
            )
            VALUES (
                @food_id,
                @option_number,
                @option_unit,
                1
            )
        `).run({
            food_id: id,
            option_number: food.serving_size,
            option_unit: food.serving_unit
        });

        return id;
    });

    const id = createFood(food);

    res.status(201).json({ id });
});

router.get('/multi', (req, res) => {
    const idsParam = String(req.query.ids ?? '');

    if (!idsParam) {
        res.json([]);
        return;
    }

    const ids = [...new Set(idsParam.split(',').map(Number))];

    if (ids.some(id => !Number.isSafeInteger(id) || id <= 0)) {
        res.status(400).json({ error: 'Invalid food IDs.' });
        return;
    }

    res.json(getFoodsByIds(ids));
});

router.put('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid food ID.' });
        return;
    }

    const food = req.body as FoodUpdateInput;
    const options = food.serving_options;

    if (
        !Array.isArray(options) ||
        options.length === 0 ||
        options.some(option =>
            !Number.isFinite(option.option_number) ||
            option.option_number <= 0 ||
            typeof option.option_unit !== 'string' ||
            !option.option_unit.trim() ||
            !Number.isFinite(option.default_servings_per_option) ||
            option.default_servings_per_option <= 0 ||
            (option.id !== undefined &&
                (!Number.isSafeInteger(option.id) || option.id <= 0))
        )
    ) {
        res.status(400).json({ error: 'Invalid serving options.' });
        return;
    }

    const optionIds = options
        .map(option => option.id)
        .filter((optionId): optionId is number => optionId !== undefined);

    if (new Set(optionIds).size !== optionIds.length) {
        res.status(400).json({ error: 'Duplicate serving option IDs.' });
        return;
    }

    const updateFood = db.transaction(() => {
        const foodExists = db.prepare(`
            SELECT 1 FROM foods WHERE id = ?
        `).get(id);

        if (!foodExists) {
            return 'not-found';
        }

        const existing = db.prepare(`
            SELECT id
            FROM serving_options
            WHERE food_id = ?
        `).all(id) as { id: number }[];

        const existingIds = new Set(existing.map(option => option.id));

        // Every submitted ID must belong to this food.
        if (optionIds.some(optionId => !existingIds.has(optionId))) {
            return 'invalid-options';
        }

        const submittedIds = new Set(optionIds);
        const removedIds = [...existingIds].filter(
            optionId => !submittedIds.has(optionId)
        );

        // Do not delete options that are referenced by diary entries.
        const isUsed = db.prepare(`
            SELECT 1
            FROM food_entries
            WHERE serving_option_id = ?
            LIMIT 1
        `);

        if (removedIds.some(optionId => isUsed.get(optionId))) {
            return 'option-in-use';
        }

        const result = db.prepare(`
            UPDATE foods
            SET
                brand = @brand,
                description = @description,
                serving_size = @serving_size,
                serving_unit = @serving_unit,
                calories = @calories,
                protein = @protein,
                carbohydrates = @carbohydrates,
                fat = @fat,
                saturated_fat = @saturated_fat,
                cholesterol = @cholesterol,
                sodium = @sodium,
                fibers = @fibers,
                sugars = @sugars,
                vit_a = @vit_a,
                vit_c = @vit_c,
                vit_d = @vit_d,
                calcium = @calcium,
                iron = @iron,
                potassium = @potassium,
                ean = @ean
            WHERE id = @id
        `).run({
            ...food,
            id,
            saturated_fat: food.saturated_fat ?? null,
            cholesterol: food.cholesterol ?? null,
            sodium: food.sodium ?? null,
            fibers: food.fibers ?? null,
            sugars: food.sugars ?? null,
            vit_a: food.vit_a ?? null,
            vit_c: food.vit_c ?? null,
            vit_d: food.vit_d ?? null,
            calcium: food.calcium ?? null,
            iron: food.iron ?? null,
            potassium: food.potassium ?? null,
            ean: food.ean ?? null
        });

        if (result.changes === 0) {
            return 'not-found';
        }

        const updateOption = db.prepare(`
            UPDATE serving_options
            SET
                option_number = @option_number,
                option_unit = @option_unit,
                default_servings_per_option = @default_servings_per_option
            WHERE id = @id
              AND food_id = @food_id
        `);

        const insertOption = db.prepare(`
            INSERT INTO serving_options (
                food_id,
                option_number,
                option_unit,
                default_servings_per_option
            )
            VALUES (
                @food_id,
                @option_number,
                @option_unit,
                @default_servings_per_option
            )
        `);

        const deleteOption = db.prepare(`
            DELETE FROM serving_options
            WHERE id = ?
              AND food_id = ?
        `);

        for (const option of options) {
            const values = {
                food_id: id,
                option_number: option.option_number,
                option_unit: option.option_unit.trim(),
                default_servings_per_option: option.default_servings_per_option
            };

            if (option.id !== undefined) {
                updateOption.run({
                    ...values,
                    id: option.id
                });
            } else {
                insertOption.run(values);
            }
        }

        for (const optionId of removedIds) {
            deleteOption.run(optionId, id);
        }

        return 'updated';
    });

    const result = updateFood();

    if (result === 'not-found') {
        res.status(404).json({ error: 'Food not found.' });
        return;
    }

    if (result === 'invalid-options') {
        res.status(400).json({
            error: 'One or more serving options do not belong to this food.'
        });
        return;
    }

    if (result === 'option-in-use') {
        res.status(409).json({
            error: 'Cannot remove a serving option that is used by diary entries.'
        });
        return;
    }

    res.json({ updated: true });
});

router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid food ID.' });
        return;
    }

    try {
        const result = db.prepare(`
            DELETE FROM foods
            WHERE id = ?
        `).run(id);

        if (result.changes === 0) {
            res.status(404).json({ error: 'Food not found.' });
            return;
        }

        res.status(204).send();
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes('FOREIGN KEY constraint failed')
        ) {
            res.status(409).json({
                error: 'Cannot delete a food that is used by diary entries.'
            });
            return;
        }

        throw error;
    }
});

router.get('/ean/:ean', async (req, res) => {
    try {
        const { ean } = req.params;

        // Check the local database first.
        const existingFood = db.prepare(`
            SELECT id
            FROM foods
            WHERE ean = ?
        `).get(ean) as { id: number } | undefined;

        if (existingFood) {
            res.json(getFoodsByIds([existingFood.id])[0]);
            return;
        }

        // Fall back to Open Food Facts.
        const food = await OpenFoodFacts.getByEAN(ean);

        if (!food) {
            res.status(404).json({ error: 'Product not found.' });
            return;
        }

        // Unsaved imports do not have serving options yet.
        res.json(food);

    } catch (error) {
        console.error('Food lookup failed:', error);

        res.status(502).json({
            error: 'Could not retrieve food information.'
        });
    }
});

export default router;
