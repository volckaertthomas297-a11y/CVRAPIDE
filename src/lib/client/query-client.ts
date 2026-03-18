export type QueryKey = readonly unknown[];

export function createQueryKey(...parts: unknown[]): QueryKey {
  return parts;
}
