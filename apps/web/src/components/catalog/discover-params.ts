export interface DiscoverFilterParams {
  q?: string;
  type?: string;
  origin?: string;
  difficulty?: string;
  surface?: string;
  sort?: string;
  page?: number;
}

export function buildDiscoverHref(
  current: DiscoverFilterParams,
  overrides: Partial<DiscoverFilterParams>,
): string {
  const merged = { ...current, ...overrides };
  const sp = new URLSearchParams();

  if (merged.q?.trim()) sp.set("q", merged.q.trim());
  if (merged.type && merged.type !== "all") sp.set("type", merged.type);
  if (merged.origin && merged.origin !== "all") sp.set("origin", merged.origin);
  if (merged.difficulty && merged.difficulty !== "all") sp.set("difficulty", merged.difficulty);
  if (merged.surface && merged.surface !== "all") sp.set("surface", merged.surface);
  if (merged.sort && merged.sort !== "popular") sp.set("sort", merged.sort);
  if (merged.page && merged.page > 1) sp.set("page", String(merged.page));

  const qs = sp.toString();
  return qs ? `/discover?${qs}` : "/discover";
}
