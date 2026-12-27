import {create, remove, type RepositoryInput, update} from "./repoUtils.ts";
import {Measurements} from "../dto/measurements.ts";
import {DateUtil} from "../../shared/util/dateUtil.ts";

const PATH = '/api/measurements';

export class MeasurementsRepository {
    private static readonly MS_PER_DAY = 86400000;

    public static async getAll(): Promise<Measurements[]> {
        const response = await fetch(PATH, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(
                `Could not fetch measurements: ${response.status}`
            );
        }

        const measurements = await response.json() as Measurements[];
        return MeasurementsRepository.fillDates(measurements)
            .sort((a, b) => this.compareMeasurementDates(a, b));
    }

    public static async getDuring(start: string, end?: string): Promise<Measurements[]> {
        const params = new URLSearchParams({start});
        if (end !== undefined) {
            params.set('end', end);
        }
        const path = `${PATH}?${params.toString()}`;

        const response = await fetch(path, {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(`Could not fetch measurements: ${response.status}`);
        }

        const measurements = await response.json() as Measurements[];
        return MeasurementsRepository.fillDates(measurements, new Date(start), end ? new Date(end) : new Date())
            .sort((a, b) => this.compareMeasurementDates(a, b));
    }

    public static async create(data: RepositoryInput<Measurements>): Promise<number> {
        return create(PATH, data);
    }

    public static async update(id: number, data: RepositoryInput<Measurements>): Promise<void> {
        return update(PATH, id, data);
    }

    public static async delete(id: number): Promise<void> {
        return remove(PATH, id);
    }


    private static fillDates(data: Measurements[], start?: Date, end?: Date): Measurements[] {
        const result: Measurements[] = [];

        const minMs = Math.min(...data.map(m => new Date(m.measured_at).getTime()));
        const maxMs = Math.max(...data.map(m => new Date(m.measured_at).getTime()));

        const startMs =  start ? new Date(start).getTime() : minMs;
        const endMs =  end ? new Date(end).getTime() : maxMs;
        let i = startMs;
        while (i <= endMs) {
            const dateString = DateUtil.toDateString(new Date(i));
            const findResult = data.find(m => m.measured_at === dateString);
            if (findResult) {
                result.push(findResult);
            } else {
                result.push(Measurements.minimal(-1, dateString))
            }
            i += MeasurementsRepository.MS_PER_DAY;
        }

        return result;
    }

    private static compareMeasurementDates(a: Measurements, b: Measurements): number {
        const dateA = new Date(a.measured_at);
        const dateB = new Date(b.measured_at);
        return dateA.getTime() - dateB.getTime();
    }
}
