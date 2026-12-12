import { Router } from 'express';
import db from '../database';
import type { IRecipe } from '../../shared/dto/recipe';
import type { IRecipeServingOption } from '../../shared/dto/servingOption';
import type { IRecipeFood } from '../../shared/dto/recipeFood';
import type { Page } from '../../shared/dto/page';
import { MAX_PAGE_SIZE } from '../constants';
import {ServingOptionInput} from "../../src/dto/servingOption";

const router = Router();

type RecipeRow = Omit<IRecipe, 'ingredients' | 'serving_options'>;
type RecipeInput = Omit<IRecipe, 'id' | 'created_at' | 'serving_options'>;
type RecipeUpdateInput = RecipeInput & { serving_options: ServingOptionInput[] };

/**
 * Retrieves recipes together with their ingredients and serving options.
 *
 * The IDs determine the order of the returned recipes.
 */
function getRecipesByIds(ids: number[]): IRecipe[] {
    if (ids.length === 0) {
        return [];
    }

    const placeholders = ids.map(() => '?').join(', ');

    const recipes = db.prepare(`
        SELECT *
        FROM recipes
        WHERE id IN (${placeholders})
    `).all(...ids) as RecipeRow[];

    const ingredients = db.prepare(`
        SELECT recipe_id, food_id, quantity, position
        FROM recipe_foods
        WHERE recipe_id IN (${placeholders})
        ORDER BY recipe_id, position
    `).all(...ids) as IRecipeFood[];

    const servingOptions = db.prepare(`
        SELECT
            id,
            food_id,
            recipe_id,
            option_number,
            option_unit,
            default_servings_per_option
        FROM serving_options
        WHERE recipe_id IN (${placeholders})
        ORDER BY recipe_id, id
    `).all(...ids) as IRecipeServingOption[];

    const ingredientsByRecipe = new Map<number, IRecipeFood[]>();
    const optionsByRecipe = new Map<number, IRecipeServingOption[]>();

    for (const ingredient of ingredients) {
        const recipeIngredients =
            ingredientsByRecipe.get(ingredient.recipe_id) ?? [];

        recipeIngredients.push(ingredient);
        ingredientsByRecipe.set(ingredient.recipe_id, recipeIngredients);
    }

    for (const option of servingOptions) {
        const options = optionsByRecipe.get(option.recipe_id) ?? [];

        options.push(option);
        optionsByRecipe.set(option.recipe_id, options);
    }

    const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));

    return ids
        .map(id => {
            const recipe = recipesById.get(id);

            if (!recipe) {
                return undefined;
            }

            return {
                ...recipe,
                ingredients: ingredientsByRecipe.get(id) ?? [],
                serving_options: optionsByRecipe.get(id) ?? []
            };
        })
        .filter((recipe): recipe is IRecipe => recipe !== undefined);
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
        FROM recipes
        WHERE name LIKE @like ESCAPE '\\'
        ORDER BY name, created_at
        LIMIT @limit OFFSET @offset
    `).all({
        like: pattern,
        limit,
        offset: start
    }) as { id: number }[];

    const recipes = getRecipesByIds(ids.map(recipe => recipe.id));

    const count = db.prepare(`
        SELECT COUNT(*) AS total
        FROM recipes
        WHERE name LIKE @like ESCAPE '\\'
    `).get({
        like: pattern
    }) as { total: number };

    const result: Page<IRecipe> = {
        data: recipes,
        total: count.total,
        pageSize: recipes.length,
        maxSize: MAX_PAGE_SIZE,
        start
    };

    res.json(result);
});

router.post('/', (req, res) => {
    const recipe = req.body as RecipeInput;

    // Create the recipe, its ingredients and its default serving option
    // together, so we cannot end up with a partially created recipe.
    const createRecipe = db.transaction((recipe: RecipeInput) => {
        const result = db.prepare(`
            INSERT INTO recipes (
                name,
                image
            )
            VALUES (
                @name,
                @image
            )
        `).run({
            name: recipe.name,
            image: recipe.image ?? null
        });

        const id = Number(result.lastInsertRowid);

        const insertIngredient = db.prepare(`
            INSERT INTO recipe_foods (
                recipe_id,
                food_id,
                quantity,
                position
            )
            VALUES (
                @recipe_id,
                @food_id,
                @quantity,
                @position
            )
        `);

        for (const ingredient of recipe.ingredients ?? []) {
            insertIngredient.run({
                recipe_id: id,
                food_id: ingredient.food_id,
                quantity: ingredient.quantity,
                position: ingredient.position
            });
        }

        db.prepare(`
            INSERT INTO serving_options (
                recipe_id,
                option_number,
                option_unit,
                default_servings_per_option
            )
            VALUES (
                @recipe_id,
                1,
                'batch',
                1
            )
        `).run({ recipe_id: id });

        return id;
    });

    const id = createRecipe(recipe);

    res.status(201).json({ id });
});

router.put('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid recipe ID.' });
        return;
    }

    const recipe = req.body as RecipeUpdateInput;
    const options = recipe.serving_options;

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

    const updateRecipe = db.transaction(() => {
        const recipeExists = db.prepare(`
            SELECT 1 FROM recipes WHERE id = ?
        `).get(id);

        if (!recipeExists) {
            return 'not-found';
        }

        const existing = db.prepare(`
            SELECT id
            FROM serving_options
            WHERE recipe_id = ?
        `).all(id) as { id: number }[];

        const existingIds = new Set(existing.map(option => option.id));

        if (optionIds.some(optionId => !existingIds.has(optionId))) {
            return 'invalid-options';
        }

        const submittedIds = new Set(optionIds);
        const removedIds = [...existingIds].filter(
            optionId => !submittedIds.has(optionId)
        );

        const isUsed = db.prepare(`
            SELECT 1
            FROM recipe_entries
            WHERE serving_option_id = ?
            LIMIT 1
        `);

        if (removedIds.some(optionId => isUsed.get(optionId))) {
            return 'option-in-use';
        }

        const result = db.prepare(`
            UPDATE recipes
            SET
                name = @name,
                image = @image
            WHERE id = @id
        `).run({
            id,
            name: recipe.name,
            image: recipe.image ?? null
        });

        if (result.changes === 0) {
            return 'not-found';
        }

        db.prepare(`
            DELETE FROM recipe_foods
            WHERE recipe_id = @id
        `).run({ id });

        const insertIngredient = db.prepare(`
            INSERT INTO recipe_foods (
                recipe_id,
                food_id,
                quantity,
                position
            )
            VALUES (
                @recipe_id,
                @food_id,
                @quantity,
                @position
            )
        `);

        for (const ingredient of recipe.ingredients ?? []) {
            insertIngredient.run({
                recipe_id: id,
                food_id: ingredient.food_id,
                quantity: ingredient.quantity,
                position: ingredient.position
            });
        }

        const updateOption = db.prepare(`
            UPDATE serving_options
            SET
                option_number = @option_number,
                option_unit = @option_unit,
                default_servings_per_option = @default_servings_per_option
            WHERE id = @id
              AND recipe_id = @recipe_id
        `);

        const insertOption = db.prepare(`
            INSERT INTO serving_options (
                recipe_id,
                option_number,
                option_unit,
                default_servings_per_option
            )
            VALUES (
                @recipe_id,
                @option_number,
                @option_unit,
                @default_servings_per_option
            )
        `);

        const deleteOption = db.prepare(`
            DELETE FROM serving_options
            WHERE id = ?
              AND recipe_id = ?
        `);

        for (const option of options) {
            const values = {
                recipe_id: id,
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

    const result = updateRecipe();

    if (result === 'not-found') {
        res.status(404).json({ error: 'Recipe not found.' });
        return;
    }

    if (result === 'invalid-options') {
        res.status(400).json({
            error: 'One or more serving options do not belong to this recipe.'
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

router.get('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid recipe ID.' });
        return;
    }

    const recipe = getRecipesByIds([id])[0];

    if (!recipe) {
        res.status(404).json({ error: 'Recipe not found.' });
        return;
    }

    res.json(recipe);
});

router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid recipe ID.' });
        return;
    }

    try {
        const result = db.prepare(`
            DELETE FROM recipes
            WHERE id = ?
        `).run(id);

        if (result.changes === 0) {
            res.status(404).json({ error: 'Recipe not found.' });
            return;
        }

        res.status(204).send();
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes('FOREIGN KEY constraint failed')
        ) {
            res.status(409).json({
                error: 'Cannot delete a recipe that is used by diary entries.'
            });
            return;
        }

        throw error;
    }
});

export default router;
