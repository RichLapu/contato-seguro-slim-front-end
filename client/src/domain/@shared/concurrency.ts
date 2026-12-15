/**
 * Executa `task` para cada item com no máximo `limit` execuções simultâneas,
 * mantendo no resultado a ordem dos itens de entrada.
 */
export async function mapWithConcurrency<T, R>(
    items: readonly T[],
    limit: number,
    task: (item: T) => Promise<R>
): Promise<R[]> {
    const results = new Array<R>(items.length);
    let next = 0;

    const worker = async () => {
        while (next < items.length) {
            const index = next++;

            results[index] = await task(items[index]);
        }
    };

    const workers = Math.max(1, Math.min(limit, items.length));

    await Promise.all(Array.from({ length: workers }, worker));

    return results;
}
