/** Public listing business labels, separate from account-level profile evidence. */
export function providerBusinessDisplay<T extends { provider: string }>(fallbackName: string, services: readonly T[]) {
  const groups = new Map<string, { key: string; name: string; services: T[] }>();
  for (const service of services) {
    const name = service.provider.trim() || fallbackName;
    const key = name.toLocaleLowerCase("en-US");
    const existing = groups.get(key);
    if (existing) existing.services.push(service);
    else groups.set(key, { key, name, services: [service] });
  }
  const businesses = [...groups.values()];
  const isMultiBusiness = businesses.length > 1;
  const names = businesses.slice(0, 2).map((group) => group.name);
  return {
    groups: businesses,
    isMultiBusiness,
    displayName: isMultiBusiness ? "Provider account" : businesses[0]?.name ?? fallbackName,
    metadataName: names.length ? names.join(" and ") + (businesses.length > 2 ? ` and ${businesses.length - 2} more` : "") : fallbackName,
  };
}
