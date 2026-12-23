export class MathUtil {
    public static setPrecision(a: number, precision: number = 2): number {
        const multiplier = Math.pow(10, precision);
        return Math.round(a * multiplier) / multiplier;
    }

    public static interpolate(values: (number | null | undefined)[]): (number | null)[] {
        const result = values.map(value =>
            typeof value === 'number' && Number.isFinite(value)
                ? value
                : null
        );

        let previousIndex = -1;

        for (let i = 0; i < result.length; i++) {
            const current = result[i];

            if (current === null) continue;

            if (previousIndex === -1) {
                // Fill leading missing values.
                for (let j = 0; j < i; j++) {
                    result[j] = current;
                }
            } else {
                // Interpolate values between the previous and current known values.
                const previous = result[previousIndex]!;
                const span = i - previousIndex;

                for (let j = previousIndex + 1; j < i; j++) {
                    const ratio = (j - previousIndex) / span;
                    result[j] = previous + ratio * (current - previous);
                }
            }

            previousIndex = i;
        }

        // Fill trailing missing values.
        if (previousIndex !== -1) {
            for (let i = previousIndex + 1; i < result.length; i++) {
                result[i] = result[previousIndex];
            }
        }

        return result;
    }
}
