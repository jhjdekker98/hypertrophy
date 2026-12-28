export class DateUtil {

    /**
     * Returns a copy of the base Date or milliseconds in a new Date object, with addition added milliseconds.
     * @param base the base date - either a date object or UNIX epoch milliseconds
     * @param addition number of milliseconds to add to the base date
     */
    public static add(base: Date|number, addition: number) {
        const baseMs = (typeof base === 'number') ? base : base.getTime();
        return new Date(baseMs + addition);
    }

    public static toDateString(date?: Date) {
        if (!date) date = new Date();
        return date.toISOString().substring(0, 10);
    }

    public static msBetween(a: Date, b: Date): number {
        return b.getTime() - a.getTime();
    }
}
