import { Pet } from "../types";
import { apiFetch } from "./client";

type RecommendResponse = {
  recommendations: Pet[];
};

export async function fetchRecommendedPets(
  token?: string | null
): Promise<Pet[]> {
  if (!token) {
    throw new Error("Not authenticated");
  }

  const data = await apiFetch<RecommendResponse>(
    "/recommend/?top_k=10",
    {},
    token
  );

  return data.recommendations || [];
}
