import type { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { CreateSchemeDto, UpdateSchemeDto } from "../dto/scheme.dto";
import {
  CACHE_KEYS,
  CACHE_TTL,
  cacheService,
} from "../cache/cache.service";

export type SchemeListQuery = {
  search?: string;
  state?: string;
  category?: string;
  page?: number;
  pageSize?: number;
};

export const schemeService = {
  async list(query: SchemeListQuery = {}) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 12));
    const skip = (page - 1) * pageSize;
    const cacheKey = CACHE_KEYS.governmentSchemes({
      search: query.search?.trim() || undefined,
      state: query.state,
      category: query.category,
      page,
      pageSize,
    });

    const cached = await cacheService.get<{
      data: Awaited<ReturnType<typeof prisma.scheme.findMany>>;
      meta: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
        categories: string[];
        states: string[];
      };
    }>(cacheKey);
    if (cached) return cached;

    const where: Prisma.SchemeWhereInput = {
      AND: [
        query.search
          ? {
              OR: [
                { title: { contains: query.search, mode: "insensitive" } },
                { description: { contains: query.search, mode: "insensitive" } },
                { benefits: { contains: query.search, mode: "insensitive" } },
                { eligibility: { contains: query.search, mode: "insensitive" } },
              ],
            }
          : {},
        query.state && query.state !== "All"
          ? { state: { equals: query.state, mode: "insensitive" } }
          : {},
        query.category && query.category !== "All"
          ? { category: { equals: query.category, mode: "insensitive" } }
          : {},
      ],
    };

    const [total, data, categories, states] = await Promise.all([
      prisma.scheme.count({ where }),
      prisma.scheme.findMany({
        where,
        orderBy: [{ lastUpdated: "desc" }, { title: "asc" }],
        skip,
        take: pageSize,
      }),
      prisma.scheme.findMany({
        distinct: ["category"],
        select: { category: true },
        orderBy: { category: "asc" },
      }),
      prisma.scheme.findMany({
        distinct: ["state"],
        select: { state: true },
        orderBy: { state: "asc" },
      }),
    ]);

    const result = {
      data,
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        categories: categories.map((c) => c.category),
        states: states.map((s) => s.state),
      },
    };

    await cacheService.set(cacheKey, result, CACHE_TTL.GOVERNMENT_SCHEMES);
    return result;
  },

  async getById(id: string) {
    const scheme = await prisma.scheme.findUnique({ where: { id } });
    if (!scheme) throw new AppError(404, "Scheme not found");
    return scheme;
  },

  async create(input: CreateSchemeDto) {
    const created = await prisma.scheme.create({
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        state: input.state ?? "All India",
        eligibility: input.eligibility,
        benefits: input.benefits,
        requiredDocuments: input.requiredDocuments ?? [],
        officialUrl: input.officialUrl || null,
        lastUpdated: input.lastUpdated ?? new Date(),
      },
    });
    await cacheService.invalidateGovernmentSchemes();
    return created;
  },

  async update(id: string, input: UpdateSchemeDto) {
    await this.getById(id);
    const updated = await prisma.scheme.update({
      where: { id },
      data: {
        ...input,
        officialUrl:
          input.officialUrl === undefined ? undefined : input.officialUrl || null,
        lastUpdated: input.lastUpdated ?? new Date(),
      },
    });
    await cacheService.invalidateGovernmentSchemes();
    return updated;
  },

  async remove(id: string) {
    await this.getById(id);
    await prisma.scheme.delete({ where: { id } });
    await cacheService.invalidateGovernmentSchemes();
  },
};
