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
    if (weight !== null && typeof weight !== 'number') {
        res.status(400).json({ error: 'Invalid weight data.' });
        return;
    }
    if (waist !== null && typeof waist !== 'number') {
        res.status(400).json({ error: 'Invalid waist data.' });
        return;
    }
    if (chest !== null && typeof chest !== 'number') {
        res.status(400).json({ error: 'Invalid chest data.' });
        return;
    }
    if (shoulder !== null && typeof shoulder !== 'number') {
        res.status(400).json({ error: 'Invalid shoulder data.' });
        return;
    }
    if (neck !== null && typeof neck !== 'number') {
        res.status(400).json({ error: 'Invalid neck data.' });
        return;
    }
    if (hips !== null && typeof hips !== 'number') {
        res.status(400).json({ error: 'Invalid hips data.' });
        return;
    }
    if (upperArms !== null && typeof upperArms !== 'number') {
        res.status(400).json({ error: 'Invalid upperArms data.' });
        return;
    }
    if (lowerArms !== null && typeof lowerArms !== 'number') {
        res.status(400).json({ error: 'Invalid lowerArms data.' });
        return;
    }
    if (upperLegs !== null && typeof upperLegs !== 'number') {
        res.status(400).json({ error: 'Invalid upperLegs data.' });
        return;
    }
    if (lowerLegs !== null && typeof lowerLegs !== 'number') {
        res.status(400).json({ error: 'Invalid lowerLegs data.' });
        return;
    }
    if (bodyFatPercentage !== null && typeof bodyFatPercentage !== 'number') {
        res.status(400).json({ error: 'Invalid bodyFatPercentage data.' });
        return;
    }
    if (bodyFatMeasurementType !== null && typeof bodyFatMeasurementType !== 'string') {
        res.status(400).json({ error: 'Invalid bodyFatMeasurementType data.' });
        return;
    }
    if (notes !== null && typeof notes !== 'string') {
        res.status(400).json({ error: 'Invalid notes data.' });
        return;
    }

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
        measuredAt,
        weight,
        waist,
        chest,
        shoulder,
        neck,
        hips,
        upperArms,
        lowerArms,
        upperLegs,
        lowerLegs,
        bodyFatPercentage,
        bodyFatMeasurementType: bodyFatMeasurementType?.trim() ?? null,
        notes: notes?.trim() ?? null,
    });

    res.status(201).json({ id: result.lastInsertRowid });
});

/**
 * Updates an existing measurement.
 */
// TODO: Implement
// router.put('/:id', (req, res) => {
// });

/**
 * Deletes a measurement.
 */
// TODO: Implement
// router.delete('/:id', (req, res) => {
// });

export default router;
