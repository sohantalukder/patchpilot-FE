/**
 * A Connect client whose methods resolve to the response's `data` (ADR-0018).
 *
 * Every API response is `{data, meta}`. Screens only need `data`; `meta.requestId` matters on errors, where
 * `problemOf` reads it. A response without `data` is a contract break and rejects.
 */
export type DataClient<T> = {
  [K in keyof T]: T[K] extends (request: infer Q, options?: infer O) => Promise<infer R>
    ? (request: Q, options?: O) => Promise<R extends { data?: infer D } ? NonNullable<D> : never>
    : never;
};

export function dataClient<T extends object>(client: T): DataClient<T> {
  return new Proxy(client, {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        const res = (await value.apply(target, args)) as { data?: unknown };
        if (res.data === undefined) throw new Error(`${String(key)}: response has no data`);
        return res.data;
      };
    },
  }) as unknown as DataClient<T>;
}
