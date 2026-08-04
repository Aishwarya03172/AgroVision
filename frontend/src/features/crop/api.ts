import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { Crop, CropSeason, CropStatus } from "@/types/dashboard";

export type CreateCropPayload = {
  farmId: string;
  name: string;
  season: CropSeason;
  plantingDate: string;
  expectedHarvestDate?: string | null;
  status?: CropStatus;
};

export type UpdateCropPayload = Partial<CreateCropPayload>;

export const cropApi = {
  list(farmId?: string) {
    return api.get<ApiSuccess<Crop[]>>("/crops", {
      params: farmId ? { farmId } : undefined,
    });
  },
  getById(id: string) {
    return api.get<ApiSuccess<Crop>>(`/crops/${id}`);
  },
  create(payload: CreateCropPayload) {
    return api.post<ApiSuccess<Crop>>("/crops", payload);
  },
  update(id: string, payload: UpdateCropPayload) {
    return api.patch<ApiSuccess<Crop>>(`/crops/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<ApiSuccess<{ message?: string }>>(`/crops/${id}`);
  },
};
