export interface Page<T> {
    data: T[];
    total: number;
    pageSize: number;
    maxSize: number;
    start: number;
}
