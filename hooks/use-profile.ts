"use client";

import useSWR, { mutate } from "swr";
import { sendJSON } from "@/lib/fetcher";
import { DEFAULT_CYCLE_START_DAY } from "@/lib/period";
import type { Profile, ProfileInput } from "@/lib/schemas/profile";

const KEY = "/api/me";

export function useProfile() {
  return useSWR<Profile>(KEY);
}

/** The user's financial month start; 1 (calendar month) until the profile loads. */
export function useCycleStartDay(): number {
  return useProfile().data?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
}

export async function updateProfile(input: ProfileInput) {
  const profile = await sendJSON<Profile>(KEY, "PATCH", input);
  await mutate(KEY, profile, { revalidate: false });
  return profile;
}
