import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/features/auth/api";
import { authKeys } from "@/features/auth/keys";
import { tokenStorage } from "@/utils";

export function useAuthProfile(enabled = true) {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: async () => (await authApi.me()).data.data,
    enabled: enabled && Boolean(tokenStorage.getAccessToken()),
    staleTime: 5 * 60_000,
  });
}
