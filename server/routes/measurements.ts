import { Router } from 'express';
import db from '../database';
import {IMeasurements} from "../../shared/dto/measurements";
import {DateUtil} from "../../shared/util/dateUtil";

const router = Router();

/**
 * Retrieves all measurements.
 */
router.get('/', (req, res) => {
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

    const startQuery = start ? `WHERE measured_at >= date('${start}')` : '';
    const endQuery = end ? (`${start ? 'AND' : 'WHERE'} measured_at <= date('${end}')`) : '';

    const measurements = db.prepare(`
        SELECT *
        FROM body_measurements
        ${startQuery}
        ${endQuery}
        ORDER BY date(measured_at) ASC
    `).all() as IMeasurements[];

    res.json(measurements);
});

/**
 * Creates a new measurement.
 */
router.post('/', (req, res) => {
    const body = req.body as Partial<Omit<IMeasurements, 'id'>> | undefined;

    let validated = validateReqBody(body);
    if (Object.hasOwn(validated, "error")) {
        res.status(400).json(validated);
        return;
    }
    validated = (validated as IMeasurements);

    const result = db.prepare(`
        INSERT INTO body_measurements (measured_at,
            weight_kg,
            waist_cm,
            chest_cm,
            shoulder_cm,
            neck_cm,
            hips_cm,
            upper_arms_cm,
            lower_arms_cm,
            upper_legs_cm,
            lower_legs_cm,
            body_fat_percentage,
            body_fat_measurement_type,
            notes)
        VALUES (@measuredAt,
            @weight,
            @waist,
            @chest,
            @shoulder,
            @neck,
            @hips,
            @upperArms,
            @lowerArms,
            @upperLegs,
            @lowerLegs,
            @bodyFatPercentage,
            @bodyFatMeasurementType,
            @notes)
    `).run({
        measuredAt: validated.measured_at,
        weight: validated.weight_kg,
        waist: validated.waist_cm,
        chest: validated.chest_cm,
        shoulder: validated.shoulder_cm,
        neck: validated.neck_cm,
        hips: validated.hips_cm,
        upperArms: validated.upper_arms_cm,
        lowerArms: validated.lower_arms_cm,
        upperLegs: validated.upper_legs_cm,
        lowerLegs: validated.lower_legs_cm,
        bodyFatPercentage: validated.body_fat_percentage,
        bodyFatMeasurementType: validated.body_fat_measurement_type?.trim() ?? null,
        notes: validated.notes?.trim() ?? null,
    });

    res.status(201).json({ id: result.lastInsertRowid });
});

/**
 * Updates an existing measurement.
 */
router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    const body = req.body as Partial<Omit<IMeasurements, 'id'>> | undefined;

    let validated = validateReqBody(body);
    if (Object.hasOwn(validated, "error")) {
        res.status(400).json(validated);
        return;
    }
    validated = (validated as IMeasurements);

    // Verify measurements entry exists
    const existingMeasurements = db.prepare(`
        SELECT id
        FROM body_measurements
        WHERE id = @id
    `).get({ id });

    if (!existingMeasurements) {
        res.status(404).json({ error: `Meal with id ${id} not found.` });
        return;
    }

    // Build update query
    const updates: string[] = [];
    const parameters: Record<string, string | number> = { id };

    if (validated.measured_at !== undefined && validated.measured_at !== null) {
        updates.push('measured_at = @measured_at');
        parameters.measured_at = validated.measured_at;
    }

    if (validated.weight_kg !== undefined && validated.weight_kg !== null) {
        updates.push('weight_kg = @weight_kg');
        parameters.weight_kg = validated.weight_kg;
    }

    if (validated.waist_cm !== undefined && validated.waist_cm !== null) {
        updates.push('waist_cm = @waist_cm');
        parameters.waist_cm = validated.waist_cm;
    }

    if (validated.chest_cm !== undefined && validated.chest_cm !== null) {
        updates.push('chest_cm = @chest_cm');
        parameters.chest_cm = validated.chest_cm;
    }

    if (validated.shoulder_cm !== undefined && validated.shoulder_cm !== null) {
        updates.push('shoulder_cm = @shoulder_cm');
        parameters.shoulder_cm = validated.shoulder_cm;
    }

    if (validated.neck_cm !== undefined && validated.neck_cm !== null) {
        updates.push('neck_cm = @neck_cm');
        parameters.neck_cm = validated.neck_cm;
    }

    if (validated.hips_cm !== undefined && validated.hips_cm !== null) {
        updates.push('hips_cm = @hips_cm');
        parameters.hips_cm = validated.hips_cm;
    }

    if (validated.upper_arms_cm !== undefined && validated.upper_arms_cm !== null) {
        updates.push('upper_arms_cm = @upper_arms_cm');
        parameters.upper_arms_cm = validated.upper_arms_cm;
    }

    if (validated.lower_arms_cm !== undefined && validated.lower_arms_cm !== null) {
        updates.push('lower_arms_cm = @lower_arms_cm');
        parameters.lower_arms_cm = validated.lower_arms_cm;
    }

    if (validated.upper_legs_cm !== undefined && validated.upper_legs_cm !== null) {
        updates.push('upper_legs_cm = @upper_legs_cm');
        parameters.upper_legs_cm = validated.upper_legs_cm;
    }

    if (validated.lower_legs_cm !== undefined && validated.lower_legs_cm !== null) {
        updates.push('lower_legs_cm = @lower_legs_cm');
        parameters.lower_legs_cm = validated.lower_legs_cm;
    }

    if (validated.body_fat_percentage !== undefined && validated.body_fat_percentage !== null) {
        updates.push('body_fat_percentage = @body_fat_percentage');
        parameters.body_fat_percentage = validated.body_fat_percentage;
    }

    if (validated.body_fat_measurement_type !== undefined && validated.body_fat_measurement_type !== null) {
        updates.push('body_fat_measurement_type = @body_fat_measurement_type');
        parameters.body_fat_measurement_type = validated.body_fat_measurement_type.trim();
    }

    if (validated.notes !== undefined && validated.notes !== null) {
        updates.push('notes = @notes');
        parameters.notes = validated.notes.trim();
    }

    db.prepare(`
        UPDATE body_measurements
        SET ${updates.join(', ')}
        WHERE id = @id
    `).run(parameters);

    // Return updated result
    const measurements = db.prepare(`
        SELECT *
        FROM body_measurements
        WHERE id = @id
    `).get({ id }) as IMeasurements | undefined;

    if (!measurements) {
        res.status(500).json({ error: 'Could not retrieve the updated measurements.' });
        return;
    }

    res.json(measurements);
});

/**
 * Deletes a measurement.
 */
router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);

    // Validate request.
    if (!Number.isSafeInteger(id) || id < 0) {
        res.status(400).json({ error: 'Invalid measurements ID.' });
        return;
    }

    const result = db.prepare(`
        DELETE FROM body_measurements
        WHERE id = @id
    `).run({ id });

    if (result.changes === 0) {
        res.status(404).json({ error: `Measurements with id ${id} not found.` });
        return;
    }

    res.status(204).send();
});

function validateReqBody(body: Partial<Omit<IMeasurements, 'id'>> | undefined): IMeasurements | { error: string } {
    const measuredAt = body?.measured_at ?? DateUtil.toDateString();
    const weight = body?.weight_kg ?? null;
    const waist = body?.waist_cm ?? null;
    const chest = body?.chest_cm ?? null;
    const shoulder = body?.shoulder_cm ?? null;
    const neck = body?.neck_cm ?? null;
    const hips = body?.hips_cm ?? null;
    const upperArms = body?.upper_arms_cm ?? null;
    const lowerArms = body?.lower_arms_cm ?? null;
    const upperLegs = body?.upper_legs_cm ?? null;
    const lowerLegs = body?.lower_legs_cm ?? null;
    const bodyFatPercentage = body?.body_fat_percentage ?? null;
    const bodyFatMeasurementType = body?.body_fat_measurement_type ?? null;
    const notes = body?.notes ?? null;

    // Validate request.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(measuredAt) ||
        !Number.isFinite(Date.parse(`${measuredAt}T00:00:00Z`)) ||
        DateUtil.toDateString(new Date(`${measuredAt}T00:00:00Z`)) !== measuredAt) {
        return { error: 'Invalid or missing date. Expected YYYY-MM-DD.' };
    }
    if (weight !== null && typeof weight !== 'number') {
        return { error: 'Invalid weight data.' };
    }
    if (waist !== null && typeof waist !== 'number') {
        return { error: 'Invalid waist data.' };
    }
    if (chest !== null && typeof chest !== 'number') {
        return { error: 'Invalid chest data.' };
    }
    if (shoulder !== null && typeof shoulder !== 'number') {
        return { error: 'Invalid shoulder data.' };
    }
    if (neck !== null && typeof neck !== 'number') {
        return { error: 'Invalid neck data.' };
    }
    if (hips !== null && typeof hips !== 'number') {
        return { error: 'Invalid hips data.' };
    }
    if (upperArms !== null && typeof upperArms !== 'number') {
        return { error: 'Invalid upperArms data.' };
    }
    if (lowerArms !== null && typeof lowerArms !== 'number') {
        return { error: 'Invalid lowerArms data.' };
    }
    if (upperLegs !== null && typeof upperLegs !== 'number') {
        return { error: 'Invalid upperLegs data.' };
    }
    if (lowerLegs !== null && typeof lowerLegs !== 'number') {
        return { error: 'Invalid lowerLegs data.' };
    }
    if (bodyFatPercentage !== null && typeof bodyFatPercentage !== 'number') {
        return { error: 'Invalid bodyFatPercentage data.' };
    }
    if (bodyFatMeasurementType !== null && typeof bodyFatMeasurementType !== 'string') {
        return { error: 'Invalid bodyFatMeasurementType data.' };
    }
    if (notes !== null && typeof notes !== 'string') {
        return { error: 'Invalid notes data.' };
    }

    return body as IMeasurements;
}

export default router;
