import { useMutation, useQuery } from "@tanstack/react-query";
import {
  predictionsApi,
  type FarmCropBody,
} from "@/features/predictions/api";
import { predictionKeys } from "@/features/predictions/keys";

export function usePredictYield() {
  return useMutation({
    mutationFn: async (body: FarmCropBody) =>
      (await predictionsApi.yield(body)).data.data,
  });
}

export function usePredictDiseaseRisk() {
  return useMutation({
    mutationFn: async (body: FarmCropBody) =>
      (await predictionsApi.diseaseRisk(body)).data.data,
  });
}

export function useDetectCropDisease() {
  return useMutation({
    mutationFn: async (input: {
      cropId: string;
      farmId: string;
      image: File;
    }) =>
      (
        await predictionsApi.detectDisease(
          input.cropId,
          input.farmId,
          input.image
        )
      ).data.data,
  });
}

export function usePredictMarketForecast() {
  return useMutation({
    mutationFn: async (body: FarmCropBody) =>
      (await predictionsApi.marketForecast(body)).data.data,
  });
}

export function useFarmHealthScore(farmId?: string, enabled = true) {
  return useQuery({
    queryKey: predictionKeys.health(farmId ?? "none"),
    queryFn: async () =>
      (await predictionsApi.healthScore(farmId!)).data.data,
    enabled: Boolean(farmId) && enabled,
    staleTime: 60_000,
  });
}
