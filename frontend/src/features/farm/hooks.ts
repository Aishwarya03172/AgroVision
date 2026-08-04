import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  farmApi,
  type CreateFarmPayload,
  type UpdateFarmPayload,
} from "@/features/farm/api";
import { farmKeys } from "@/features/farm/keys";
import { invalidate } from "@/lib/invalidate";

export function useFarms(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: farmKeys.list(),
    queryFn: async () => (await farmApi.list()).data.data,
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useFarm(id?: string) {
  return useQuery({
    queryKey: farmKeys.detail(id ?? "none"),
    queryFn: async () => (await farmApi.getById(id!)).data.data,
    enabled: Boolean(id),
  });
}

/** Prefetch farms (e.g. before opening farmer dashboard). */
export function usePrefetchFarms() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.prefetchQuery({
      queryKey: farmKeys.list(),
      queryFn: async () => (await farmApi.list()).data.data,
      staleTime: 60_000,
    });
}

export function useCreateFarm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateFarmPayload) =>
      (await farmApi.create(payload)).data.data,
    onSuccess: (farm) => invalidate.afterFarmMutation(queryClient, farm.id),
  });
}

export function useUpdateFarm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateFarmPayload;
    }) => (await farmApi.update(id, payload)).data.data,
    onSuccess: (farm) => invalidate.afterFarmMutation(queryClient, farm.id),
  });
}

export function useDeleteFarm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await farmApi.remove(id);
      return id;
    },
    onSuccess: (id) => invalidate.afterFarmMutation(queryClient, id),
  });
}

export function invalidateFarmQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: farmKeys.all });
}
