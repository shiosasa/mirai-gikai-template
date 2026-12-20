import "server-only";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  findElectionBySlug,
  findElectionCandidateById,
  findTopElectionBanner,
} from "../repositories/election-repository";

export const getTopElectionBanner = unstable_cache(
  findTopElectionBanner,
  ["election-top-banner"],
  { revalidate: 300, tags: [CACHE_TAGS.ELECTIONS, CACHE_TAGS.HOMEPAGE] }
);

export const getElectionDetailBySlug = unstable_cache(
  (slug: string) => findElectionBySlug(slug),
  ["election-detail-by-slug"],
  { revalidate: 300, tags: [CACHE_TAGS.ELECTIONS] }
);

export const getElectionCandidateDetail = unstable_cache(
  (slug: string, candidateId: string) =>
    findElectionCandidateById(slug, candidateId),
  ["election-candidate-detail"],
  { revalidate: 300, tags: [CACHE_TAGS.ELECTIONS] }
);
