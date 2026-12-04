export type MayorPolicy = {
  motto: string | null;
  pillars: string[];
};

export type MayorPolicyInput = {
  bio?: string | null;
  policy_motto?: string | null;
  policy_heading?: string | null;
  policy_pillars?: readonly string[] | null;
};

export type ResolvedMayorPolicy = {
  motto: string | null;
  heading: string | null;
  pillars: string[];
};

export function extractMayorPolicy(bio: string | null): MayorPolicy {
  if (!bio) return { motto: null, pillars: [] };

  const motto = bio.match(/「([^」]+)」を基本方針/)?.[1] ?? null;
  const pillarText = bio.match(
    /((?:「[^」]+」[、・と\s]*){5})の[5５五]つ[^。]*柱/
  )?.[1];
  const pillars = pillarText
    ? Array.from(pillarText.matchAll(/「([^」]+)」/g), (match) => match[1])
    : [];

  return { motto, pillars };
}

export function resolveMayorPolicy(
  input: MayorPolicyInput
): ResolvedMayorPolicy {
  const motto = input.policy_motto?.trim() || null;
  const rawHeading = input.policy_heading?.trim() || null;
  const pillars = (input.policy_pillars ?? [])
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (motto !== null || rawHeading !== null || pillars.length > 0) {
    return {
      motto,
      heading:
        rawHeading ??
        (pillars.length > 0 ? `まちづくりの${pillars.length}つの柱` : null),
      pillars,
    };
  }

  const extracted = extractMayorPolicy(input.bio ?? null);
  return {
    motto: extracted.motto,
    heading:
      extracted.pillars.length > 0
        ? `まちづくりの${extracted.pillars.length}つの柱`
        : null,
    pillars: extracted.pillars,
  };
}
