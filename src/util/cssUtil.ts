export class CssUtil {
    public static getPropertyValue(propertyName: string): string {
        return document.body.computedStyleMap().get(propertyName)?.toString() ?? propertyName;
    }
}
