import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { Farm, SoilType } from "@/types/dashboard";

export type CreateFarmPayload = {
  name: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  soilType: SoilType;
  areaAcres: number;
};

export type UpdateFarmPayload = Partial<CreateFarmPayload>;

export const farmApi = {
  list() {
    return api.get<ApiSuccess<Farm[]>>("/farms");
  },
  getById(id: string) {
    return api.get<ApiSuccess<Farm>>(`/farms/${id}`);
  },
  create(payload: CreateFarmPayload) {
    return api.post<ApiSuccess<Farm>>("/farms", payload);
  },
  update(id: string, payload: UpdateFarmPayload) {
    return api.patch<ApiSuccess<Farm>>(`/farms/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<ApiSuccess<Farm>>(`/farms/${id}`);
  },
};
