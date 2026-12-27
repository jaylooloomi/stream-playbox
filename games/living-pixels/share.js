export function mapLink(href, seed, plan, trees) {
  const url = new URL(href);
  url.search = "";
  url.searchParams.set("seed", seed);
  if (trees.length) {
    const grove = trees.map(({ position: { x, z }, userData: { kind } }) =>
      [Math.round(x * 100), Math.round(z * 100), kind].join("."),
    );
    url.searchParams.set("grove", grove.join("_"));
  }
  url.hash = "quay=" + plan;
  return url.href;
}

export function readGrove(raw) {
  if (!raw || raw.length > 325) return [];
  const rows = raw.split("_");
  if (rows.length > 25) return [];
  const trees = [];
  for (const row of rows) {
    if (!/^-?\d{1,4}\.-?\d{3}\.[012]$/.test(row)) return [];
    const [x, z, kind] = row.split(".").map(Number);
    if (Math.abs(x) > 3400 || Math.abs(z) < 250 || Math.abs(z) > 700) return [];
    trees.push({ x: x / 100, z: z / 100, kind });
  }
  return trees;
}
