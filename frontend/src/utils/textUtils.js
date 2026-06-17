/**
 * Decode malformed Unicode escape sequences (e.g. u0628u062e...) into readable text.
 */
export function decodeDisplayText(str) {
  if (!str || typeof str !== 'string') return str;

  const trimmed = str.trim();
  if (!trimmed) return str;

  // Already readable Arabic/Latin — no escape sequences
  if (!/\\u[0-9a-fA-F]{4}/.test(trimmed) && !/(?:^|[^\\])u[0-9a-fA-F]{4}/.test(trimmed)) {
    return str;
  }

  try {
    const normalized = trimmed
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
      .replace(/(?<![\\])u([0-9a-fA-F]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
    return normalized;
  } catch {
    return str;
  }
}

export function normalizeProductText(product) {
  if (!product) return product;
  const copy = { ...product };
  if (copy.scent_family) copy.scent_family = decodeDisplayText(copy.scent_family);
  for (const field of ['topNotes', 'heartNotes', 'baseNotes']) {
    if (Array.isArray(copy[field])) {
      copy[field] = copy[field].map(decodeDisplayText);
    }
  }
  return copy;
}
