import type {Page} from "../../shared/dto/page.ts";

export type RepositoryInput<T> = Partial<Omit<T, 'id' | 'created_at'>>;

export async function getPage<T>(
    path: string,
    clone: (data: T) => T,
    like: string = '',
    start: number = 0,
    pageSize: number = 10
): Promise<Page<T>> {
    const params = new URLSearchParams({
        like,
        start: String(start),
        pageSize: String(pageSize)
    });

    const response = await fetch(`${path}?${params}`, {
        cache: 'no-store'
    });

    if (!response.ok) {
        throw new Error(`Could not fetch data from ${path}: ${response.status}`);
    }

    const result = await response.json() as Page<T>;

    return {
        ...result,
        data: result.data.map(clone)
    };
}

export async function create<T>(
    path: string,
    data: RepositoryInput<T>
): Promise<number> {
    const response = await fetch(path, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error(`Could not create resource at ${path}: ${response.status}`);
    }

    const result: { id: number } = await response.json();
    return result.id;
}

export async function update<T>(
    path: string,
    id: number,
    data: RepositoryInput<T>
): Promise<void> {
    const response = await fetch(`${path}/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error(`Could not update resource with ID ${id}: ${response.status}`);
    }
}

export async function remove(
    path: string,
    id: number
): Promise<void> {
    const response = await fetch(`${path}/${id}`, {
        method: 'DELETE'
    });

    if (!response.ok) {
        throw new Error(`Could not delete resource with ID ${id}: ${response.status}`);
    }
}
