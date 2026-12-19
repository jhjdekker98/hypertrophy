import { Router } from 'express';
import db from '../database';
import type { IMeal } from '../../shared/dto/diary/meal';

const router = Router();

/**
 * Retrieves all meals.
 */
router.get('/', (_req, res) => {
    const meals = db.prepare(`
        SELECT id, name, archived
        FROM meals
        ORDER BY id
    `).all() as IMeal[];

    res.json(meals);
});

/**
 * Creates a new meal.
 */
router.post('/', (req, res) => {
    const body = req.body as Partial<Omit<IMeal, 'id' | 'archived'>> | undefined;

    const name = body?.name;

    // Validate request.
    if (typeof name !== 'string' ||
        name.trim().length === 0
    ) {
        res.status(400).json({ error: 'Invalid meal data.' });
        return;
    }

    const result = db.prepare(`
        INSERT INTO meals (name, archived)
        VALUES (@name, 0)
    `).run({
        name: name.trim()
    });

    res.status(201).json({ id: result.lastInsertRowid });
});

/**
 * Updates an existing meal.
 */
router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const body = req.body as Partial<Omit<IMeal, 'id'>> | undefined;

    const name = body?.name;
    const archived = body?.archived;

    // Validate request.
    if (
        !Number.isSafeInteger(id) ||
        id < 0 ||
        ( name === undefined && archived === undefined) ||
        (name !== undefined && (
            typeof name !== 'string' ||
            name.trim().length === 0)
        ) ||
        (archived !== undefined && typeof archived !== 'boolean')
    ) {
        res.status(400).json({ error: 'Invalid meal data.' });
        return;
    }

    const existingMeal = db.prepare(`
        SELECT id
        FROM meals
        WHERE id = @id
    `).get({ id });

    if (!existingMeal) {
        res.status(404).json({ error: `Meal with id ${id} not found.` });
        return;
    }

    const updates: string[] = [];
    const parameters: Record<string, string | number> = { id };

    if (name !== undefined) {
        updates.push('name = @name');
        parameters.name = name.trim();
    }

    if (archived !== undefined) {
        updates.push('archived = @archived');
        parameters.archived = archived ? 1 : 0;
    }

    db.prepare(`
        UPDATE meals
        SET ${updates.join(', ')}
        WHERE id = @id
    `).run(parameters);

    const meal = db.prepare(`
        SELECT id, name, archived
        FROM meals
        WHERE id = @id
    `).get({ id }) as IMeal | undefined;

    if (!meal) {
        res.status(500).json({ error: 'Could not retrieve the updated meal.' });
        return;
    }

    res.json(meal);
});

/**
 * Deletes a meal.
 */
router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);

    // Validate request.
    if (!Number.isSafeInteger(id) || id < 0) {
        res.status(400).json({ error: 'Invalid meal ID.' });
        return;
    }

    const result = db.prepare(`
        DELETE FROM meals
        WHERE id = @id
    `).run({ id });

    if (result.changes === 0) {
        res.status(404).json({ error: `Meal with id ${id} not found.` });
        return;
    }

    res.status(204).send();
});

export default router;
