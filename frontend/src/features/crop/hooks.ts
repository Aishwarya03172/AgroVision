import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cropApi,
  type CreateCropPayload,
  type UpdateCropPayload,
} from "@/features/crop/api";
import { cropKeys } from "@/features/crop/keys";
import { invalidate } from "@/lib/invalidate";

export function useCrops(farmId?: string) {
  return useQuery({
    queryKey: cropKeys.list(farmId),
    queryFn: async () => (await cropApi.list(farmId)).data.data,
    staleTime: 60_000,
  });
}

export function useCreateCrop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCropPayload) =>
      (await cropApi.create(payload)).data.data,
    onSuccess: () => invalidate.afterCropMutation(queryClient),
  });
}

export function useUpdateCrop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateCropPayload;
    }) => (await cropApi.update(id, payload)).data.data,
    onSuccess: () => invalidate.afterCropMutation(queryClient),
  });
}

export function useDeleteCrop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await cropApi.remove(id);
      return id;
    },
    onSuccess: () => invalidate.afterCropMutation(queryClient),
  });
}

export function invalidateCropQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: cropKeys.all });
}
