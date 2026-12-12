export class NumberUtil {
    public static setPrecision(a: number, precision: number = 2): number {
        const multiplier = Math.pow(10, precision);
        return Math.round(a * multiplier) / multiplier;
    }
}