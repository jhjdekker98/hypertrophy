import { Router } from 'express';
import db from '../database';
import type { IDiaryEntry } from '../../shared/dto/diary/diaryEntry';
import type { IFoodEntry } from '../../shared/dto/diary/foodEntry';
import type { IRecipeEntry } from '../../shared/dto/diary/recipeEntry';
import type { ICreateFoodEntry } from '../../shared/dto/diary/createFoodEntry';
import type { ICreateRecipeEntry } from '../../shared/dto/diary/createRecipeEntry';
import type { IUpdateDiaryEntry } from '../../shared/dto/diary/updateDiaryEntry';
import {DateUtil} from "../../shared/util/dateUtil";
import type {IDiaryDailyTotal} from "../../shared/dto/diary/diaryDailyTotal";

const router = Router();

/**
 * Selects a food diary entry and calculates its current nutritional values.
 */
const FOOD_ENTRY_QUERY = `
    SELECT
        entry.id,
        'food' AS type,
        entry.serving_option_id,
        entry.meal_id,
        entry.logged_at,
        entry.quantity,
        option.option_number AS serving_option_number,
        option.option_unit AS serving_option_unit,

        food.calories
            * option.default_servings_per_option
            * entry.quantity AS calories,
        food.protein
            * option.default_servings_per_option
            * entry.quantity AS protein,
        food.carbohydrates
            * option.default_servings_per_option
            * entry.quantity AS carbohydrates,
        food.fat
            * option.default_servings_per_option
            * entry.quantity AS fat,

        food.saturated_fat
            * option.default_servings_per_option
            * entry.quantity AS saturated_fat,
        food.cholesterol
            * option.default_servings_per_option
            * entry.quantity AS cholesterol,
        food.sodium
            * option.default_servings_per_option
            * entry.quantity AS sodium,
        food.fibers
            * option.default_servings_per_option
            * entry.quantity AS fibers,
        food.sugars
            * option.default_servings_per_option
            * entry.quantity AS sugars,
        food.vit_a
            * option.default_servings_per_option
            * entry.quantity AS vit_a,
        food.vit_c
            * option.default_servings_per_option
            * entry.quantity AS vit_c,
        food.vit_d
            * option.default_servings_per_option
            * entry.quantity AS vit_d,
        food.calcium
            * option.default_servings_per_option
            * entry.quantity AS calcium,
        food.iron
            * option.default_servings_per_option
            * entry.quantity AS iron,
        food.potassium
            * option.default_servings_per_option
            * entry.quantity AS potassium,

        food.id AS food_id,
        food.brand AS food_brand,
        food.description AS food_description

    FROM food_entries entry
    JOIN serving_options option
        ON option.id = entry.serving_option_id
    JOIN foods food
        ON food.id = option.food_id
`;

/**
 * Selects a recipe diary entry and calculates its current nutritional values
 * from the recipe's current ingredients.
 */
const RECIPE_ENTRY_QUERY = `
    SELECT
        entry.id,
        'recipe' AS type,
        entry.serving_option_id,
        entry.meal_id,
        entry.logged_at,
        entry.quantity,
        option.option_number AS serving_option_number,
        option.option_unit AS serving_option_unit,

        COALESCE(SUM(food.calories * ingredient.quantity), 0)
            * option.default_servings_per_option
            * entry.quantity AS calories,
        COALESCE(SUM(food.protein * ingredient.quantity), 0)
            * option.default_servings_per_option
            * entry.quantity AS protein,
        COALESCE(SUM(food.carbohydrates * ingredient.quantity), 0)
            * option.default_servings_per_option
            * entry.quantity AS carbohydrates,
        COALESCE(SUM(food.fat * ingredient.quantity), 0)
            * option.default_servings_per_option
            * entry.quantity AS fat,

        SUM(food.saturated_fat * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS saturated_fat,
        SUM(food.cholesterol * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS cholesterol,
        SUM(food.sodium * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS sodium,
        SUM(food.fibers * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS fibers,
        SUM(food.sugars * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS sugars,
        SUM(food.vit_a * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS vit_a,
        SUM(food.vit_c * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS vit_c,
        SUM(food.vit_d * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS vit_d,
        SUM(food.calcium * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS calcium,
        SUM(food.iron * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS iron,
        SUM(food.potassium * ingredient.quantity)
            * option.default_servings_per_option
            * entry.quantity AS potassium,

        recipe.id AS recipe_id,
        recipe.name AS recipe_name

    FROM recipe_entries entry
    JOIN serving_options option
        ON option.id = entry.serving_option_id
    JOIN recipes recipe
        ON recipe.id = option.recipe_id
    LEFT JOIN recipe_foods ingredient
        ON ingredient.recipe_id = recipe.id
    LEFT JOIN foods food
        ON food.id = ingredient.food_id
`;

/**
 * Retrieves one food diary entry with its current nutritional values.
 */
function getFoodEntry(id: number): IFoodEntry | undefined {
    return db.prepare(`
        ${FOOD_ENTRY_QUERY}
        WHERE entry.id = @id
        ORDER BY date(entry.logged_at) DESC
    `).get({ id }) as IFoodEntry | undefined;
}

/**
 * Retrieves one recipe diary entry with its current nutritional values.
 */
function getRecipeEntry(id: number): IRecipeEntry | undefined {
    return db.prepare(`
        ${RECIPE_ENTRY_QUERY}
        WHERE entry.id = @id
        GROUP BY entry.id, option.id, recipe.id
    `).get({ id }) as IRecipeEntry | undefined;
}

router.get('/', (req, res) => {
    const date = String(req.query.date ?? '');
    const mealIdParam = req.query.meal_id;
    let meal_id: number | null = null;
    if (mealIdParam !== undefined) {
        if (typeof mealIdParam !== 'string' ||
            !/^\d+$/.test(mealIdParam) ||
            !Number.isSafeInteger(Number(mealIdParam))) {
            res.status(400).json({ error: 'Invalid meal ID.' });
            return;
        }
    }
    meal_id = Number(mealIdParam);

    // Validate YYYY-MM-DD and reject invalid calendar dates.
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(`${date}T00:00:00Z`)) ||
        DateUtil.toDateString(new Date(`${date}T00:00:00Z`)) !== date
    ) {
        res.status(400).json({
            error: 'Invalid or missing date. Expected YYYY-MM-DD.'
        });
        return;
    }

    const foodEntries = db.prepare(`
        ${FOOD_ENTRY_QUERY}
        WHERE entry.logged_at >= @date
          AND entry.logged_at < date(@date, '+1 day')
          AND (@meal_id IS NULL OR entry.meal_id = @meal_id)
    `).all({ date, meal_id }) as IFoodEntry[];

    const recipeEntries = db.prepare(`
        ${RECIPE_ENTRY_QUERY}
        WHERE entry.logged_at >= @date
          AND entry.logged_at < date(@date, '+1 day')
          AND (@meal_id IS NULL OR entry.meal_id = @meal_id)
        GROUP BY entry.id, option.id, recipe.id
    `).all({ date, meal_id }) as IRecipeEntry[];

    const entries: IDiaryEntry[] = [
        ...foodEntries,
        ...recipeEntries
    ];

    entries.sort((a, b) =>
        a.logged_at.localeCompare(b.logged_at) ||
        a.type.localeCompare(b.type) ||
        a.id - b.id
    );

    res.json(entries);
});

router.get('/total', (req, res) => {
    const start = req.query.start ? String(req.query.start) : null;
    const end = req.query.end ? String(req.query.end) : null;

    // Validate YYYY-MM-DD and reject invalid calendar dates.
    if (start && (
        !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
        !Number.isFinite(Date.parse(`${start}T00:00:00Z`)) ||
        DateUtil.toDateString(new Date(`${start}T00:00:00Z`)) !== start
    )) {
        res.status(400).json({
            error: 'Invalid start date. Expected YYYY-MM-DD.'
        });
        return;
    }

    if (end && (
        !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
        !Number.isFinite(Date.parse(`${end}T00:00:00Z`)) ||
        DateUtil.toDateString(new Date(`${end}T00:00:00Z`)) !== end
    )) {
        res.status(400).json({
            error: 'Invalid end date. Expected YYYY-MM-DD.'
        });
        return;
    }

    if (start && end && start > end) {
        res.status(400).json({
            error: 'Start date must not be later than end date.'
        });
        return;
    }

    const dateFilter = ` WHERE (@start IS NULL OR date(entry.logged_at) >= @start)
                         AND (@end IS NULL OR date(entry.logged_at) <= @end)`;

    const query = `
        WITH entries AS (
            SELECT
                logged_at,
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
                potassium
            FROM (
                ${FOOD_ENTRY_QUERY}
            )
            WHERE (@start IS NULL OR date(logged_at) >= @start)
              AND (@end IS NULL OR date(logged_at) <= @end)
    
            UNION ALL
    
            SELECT
                logged_at,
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
                potassium
            FROM (
                ${RECIPE_ENTRY_QUERY}
                GROUP BY entry.id
            )
            WHERE (@start IS NULL OR date(logged_at) >= @start)
              AND (@end IS NULL OR date(logged_at) <= @end)
        )
    
        SELECT
            date(logged_at) AS date,
    
            SUM(calories) AS calories,
            SUM(protein) AS protein,
            SUM(carbohydrates) AS carbohydrates,
            SUM(fat) AS fat,
    
            SUM(saturated_fat) AS saturated_fat,
            SUM(cholesterol) AS cholesterol,
            SUM(sodium) AS sodium,
            SUM(fibers) AS fibers,
            SUM(sugars) AS sugars,
            SUM(vit_a) AS vit_a,
            SUM(vit_c) AS vit_c,
            SUM(vit_d) AS vit_d,
            SUM(calcium) AS calcium,
            SUM(iron) AS iron,
            SUM(potassium) AS potassium
    
        FROM entries
        GROUP BY date(logged_at)
        ORDER BY date(logged_at)
    `;

    const totals = db.prepare(query).all({ start, end }) as IDiaryDailyTotal[];
    res.json(totals);
});

router.post('/food', (req, res) => {
    const body = req.body as Partial<ICreateFoodEntry> | undefined;
    const meal_id = body?.meal_id;

    const serving_option_id = body?.serving_option_id;
    const quantity = body?.quantity;
    const logged_at = body?.logged_at;

    // Validate request.
    if (
        typeof serving_option_id !== 'number' ||
        !Number.isSafeInteger(serving_option_id) ||
        serving_option_id <= 0 ||
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        typeof meal_id !== 'number' ||
        !Number.isSafeInteger(meal_id) ||
        meal_id < 0 ||
        (logged_at !== undefined && typeof logged_at !== 'string')
    ) {
        res.status(400).json({ error: 'Invalid food entry data.' });
        return;
    }

    // Make sure this is a food serving option, not a recipe option.
    const servingOption = db.prepare(`
        SELECT food_id
        FROM serving_options
        WHERE id = @id
          AND food_id IS NOT NULL
          AND recipe_id IS NULL
    `).get({ id: serving_option_id }) as { food_id: number } | undefined;

    if (!servingOption) {
        res.status(404).json({ error: 'Food serving option not found.' });
        return;
    }

    const meal = db.prepare(`
        SELECT id
        FROM meals
        WHERE id = @meal_id
    `).get({ meal_id });

    if (!meal) {
        res.status(404).json({ error: 'Meal not found.' });
        return;
    }

    // Check whether this food has already been logged on this date.
    // Different serving options of the same food count as duplicates.
    const duplicate = db.prepare(`
        SELECT entry.id
        FROM food_entries entry
        JOIN serving_options option
            ON option.id = entry.serving_option_id
        WHERE option.food_id = @food_id
          AND date(entry.logged_at) = date(
              COALESCE(@logged_at, CURRENT_TIMESTAMP)
          )
          AND entry.meal_id = @meal_id 
    `).get({
        food_id: servingOption.food_id,
        logged_at: logged_at ?? null,
        meal_id
    });

    if (duplicate) {
        // TODO: Allow users to choose whether to ignore duplicates or combine quantities.
        res.status(409).json({
            error: 'This food has already been logged today.'
        });
        return;
    }

    const result = db.prepare(`
        INSERT INTO food_entries (
            serving_option_id,
            meal_id,
            logged_at,
            quantity
        )
        VALUES (
            @serving_option_id,
            @meal_id,
            COALESCE(@logged_at, CURRENT_TIMESTAMP),
            @quantity
        )
    `).run({
        serving_option_id,
        meal_id,
        logged_at: logged_at ?? null,
        quantity
    });

    const entry = getFoodEntry(Number(result.lastInsertRowid));

    if (!entry) {
        res.status(500).json({ error: 'Could not retrieve the created entry.' });
        return;
    }

    res.status(201).json(entry);
});

router.post('/recipe', (req, res) => {
    const body = req.body as Partial<ICreateRecipeEntry> | undefined;
    const meal_id = body?.meal_id;

    const serving_option_id = body?.serving_option_id;
    const quantity = body?.quantity;
    const logged_at = body?.logged_at;

    // Validate request.
    if (
        typeof serving_option_id !== 'number' ||
        !Number.isSafeInteger(serving_option_id) ||
        serving_option_id <= 0 ||
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        typeof meal_id !== 'number' ||
        !Number.isSafeInteger(meal_id) ||
        meal_id < 0 ||
        (logged_at !== undefined && typeof logged_at !== 'string')
    ) {
        res.status(400).json({ error: 'Invalid recipe entry data.' });
        return;
    }

    // Make sure this is a recipe serving option, not a food option.
    const servingOption = db.prepare(`
        SELECT recipe_id
        FROM serving_options
        WHERE id = @id
          AND food_id IS NULL
          AND recipe_id IS NOT NULL
    `).get({ id: serving_option_id }) as { recipe_id: number } | undefined;

    if (!servingOption) {
        res.status(404).json({ error: 'Recipe serving option not found.' });
        return;
    }

    const meal = db.prepare(`
        SELECT id
        FROM meals
        WHERE id = @meal_id
    `).get({ meal_id });

    if (!meal) {
        res.status(404).json({ error: 'Meal not found.' });
        return;
    }

    // Check whether this recipe has already been logged on this date.
    // Different serving options of the same recipe count as duplicates.
    const duplicate = db.prepare(`
        SELECT entry.id
        FROM recipe_entries entry
        JOIN serving_options option
            ON option.id = entry.serving_option_id
        WHERE option.recipe_id = @recipe_id
          AND date(entry.logged_at) = date(
              COALESCE(@logged_at, CURRENT_TIMESTAMP)
          )
          AND entry.meal_id = @meal_id
    `).get({
        recipe_id: servingOption.recipe_id,
        logged_at: logged_at ?? null,
        meal_id
    });

    if (duplicate) {
        res.status(409).json({
            error: 'This recipe has already been logged today.'
        });
        return;
    }

    const result = db.prepare(`
        INSERT INTO recipe_entries (
            serving_option_id,
            meal_id,
            logged_at,
            quantity
        )
        VALUES (
            @serving_option_id,
            @meal_id,
            COALESCE(@logged_at, CURRENT_TIMESTAMP),
            @quantity
        )
    `).run({
        serving_option_id,
        meal_id,
        logged_at: logged_at ?? null,
        quantity
    });

    const entry = getRecipeEntry(Number(result.lastInsertRowid));

    if (!entry) {
        res.status(500).json({ error: 'Could not retrieve the created entry.' });
        return;
    }

    res.status(201).json(entry);
});

router.put('/:type/:id', (req, res) => {
    const { type } = req.params;
    const id = Number(req.params.id);
    const body = req.body as Partial<IUpdateDiaryEntry> | undefined;

    const serving_option_id = body?.serving_option_id;
    const quantity = body?.quantity;

    // Validate request.
    if (
        (type !== 'food' && type !== 'recipe') ||
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof serving_option_id !== 'number' ||
        !Number.isSafeInteger(serving_option_id) ||
        serving_option_id <= 0 ||
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity <= 0
    ) {
        res.status(400).json({ error: 'Invalid diary entry data.' });
        return;
    }

    const table = type === 'food' ? 'food_entries' : 'recipe_entries';

    // Make sure the diary entry exists.
    const existingEntry = db.prepare(`
        SELECT id
        FROM ${table}
        WHERE id = @id
    `).get({ id });

    if (!existingEntry) {
        res.status(404).json({
            error: `Diary ${type} entry with id ${id} not found.`
        });
        return;
    }

    // Make sure the serving option belongs to the correct type.
    const servingOption = db.prepare(`
        SELECT id
        FROM serving_options
        WHERE id = @serving_option_id
          AND ${type === 'food' ? 'food_id IS NOT NULL AND recipe_id IS NULL' : 'food_id IS NULL AND recipe_id IS NOT NULL'}
    `).get({ serving_option_id });

    if (!servingOption) {
        res.status(404).json({
            error: `${type === 'food' ? 'Food' : 'Recipe'} serving option not found.`
        });
        return;
    }

    db.prepare(`
        UPDATE ${table}
        SET
            serving_option_id = @serving_option_id,
            quantity = @quantity
        WHERE id = @id
    `).run({
        id,
        serving_option_id,
        quantity
    });

    const entry = type === 'food'
        ? getFoodEntry(id)
        : getRecipeEntry(id);

    if (!entry) {
        res.status(500).json({ error: 'Could not retrieve the updated entry.' });
        return;
    }

    res.json(entry);
});

router.delete('/:type/:id', (req, res) => {
    const { type } = req.params;
    const id = Number(req.params.id);

    // Validate request.
    if (
        (type !== 'food' && type !== 'recipe') ||
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        res.status(400).json({ error: 'Invalid diary entry ID or type.' });
        return;
    }

    // The table name is selected from a fixed whitelist.
    const table = type === 'food' ? 'food_entries' : 'recipe_entries';

    const result = db.prepare(`
        DELETE FROM ${table}
        WHERE id = @id
    `).run({ id });

    if (result.changes === 0) {
        res.status(404).json({
            error: `Diary ${type} entry with id ${id} not found.`
        });
        return;
    }

    res.status(204).send();
});

export default router;
