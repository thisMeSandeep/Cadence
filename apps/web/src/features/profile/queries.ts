import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateProfileInput, UserStatus } from "@cadence/types";
import { apiFetch } from "../../lib/api";
import { qk } from "../../lib/query-keys";

export type Profile = {
  id: string;
  name: string;
  email?: string; // present only on the signed-in user's own profile
  image: string | null;
  status: UserStatus | null;
  statusMessage: string | null;
  statusClearAt: string | null;
  bio: string | null;
  jobTitle: string | null;
  pronouns: string | null;
  location: string | null;
  createdAt: string;
};

// The signed-in user's own (editable) profile.
export function useProfile() {
  return useQuery({
    queryKey: qk.profile,
    queryFn: () => apiFetch<Profile>("/me"),
  });
}

// A teammate's public profile (no email).
export function usePublicProfile(userId: string) {
  return useQuery({
    queryKey: qk.userProfile(userId),
    queryFn: () => apiFetch<Profile>(`/users/${userId}`),
    enabled: Boolean(userId),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateProfileInput) =>
      apiFetch<Profile>("/me", { method: "PATCH", body: patch }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.profile });
      // Name/avatar show in the header from the session, so refresh that too.
      void queryClient.invalidateQueries({ queryKey: qk.me });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiFetch<Profile>("/me/avatar", { method: "POST", body: form });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.profile });
      void queryClient.invalidateQueries({ queryKey: qk.me });
    },
  });
}
