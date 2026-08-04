import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { Scheme, SchemeListResponse } from "@/types/dashboard";

export const schemesApi = {
  list(params?: {
    search?: string;
    state?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }) {
    return api.get<SchemeListResponse>("/schemes", { params });
  },
  getById(id: string) {
    return api.get<ApiSuccess<Scheme>>(`/schemes/${id}`);
  },
};
