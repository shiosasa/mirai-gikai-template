export type MayorPolicy = {
  motto: string | null;
  pillars: string[];
};

export function extractMayorPolicy(bio: string | null): MayorPolicy {
  if (!bio) return { motto: null, pillars: [] };

  const motto = bio.match(/「([^」]+)」を基本方針/)?.[1] ?? null;
  const pillarText = bio.match(
    /((?:「[^」]+」[、・と\s]*)+)(?:の|を)(?:[\d０-９一二三四五六七八九十]+つ(?:の|を)?)?[^。「]*?柱/
  )?.[1];
  const pillars = pillarText
    ? Array.from(pillarText.matchAll(/「([^」]+)」/g), (match) => match[1])
    : [];

  return { motto, pillars };
}

export function formatMayorPolicyHeading(pillarCount: number): string {
  return pillarCount > 0
    ? `まちづくりの${pillarCount}つの柱`
    : "まちづくりの柱";
}
