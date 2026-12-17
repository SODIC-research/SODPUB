const replacements: Record<string, string> = {
  ä: "ae",
  ö: "oe",
  ü: "ue",
  Ä: "ae",
  Ö: "oe",
  Ü: "ue",
  ß: "ss"
};

export const normalizeHeaderName = (value: string) => {
  const replaced = value
    .split("")
    .map((char) => replacements[char] ?? char)
    .join("");
  return replaced
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_{2,}/g, "_") || "column";
};

export const uniqueNames = (names: string[]) => {
  const reserved = new Set(names);
  const used = new Set<string>();
  return names.map((name) => {
    let candidate = name;
    let suffix = 2;
    while (used.has(candidate)) {
      do { candidate = `${name}_${suffix++}`; } while (reserved.has(candidate) || used.has(candidate));
    }
    used.add(candidate);
    return candidate;
  });
};
