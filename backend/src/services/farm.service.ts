import { prisma } from "../config/database";
import type { CreateFarmDto, UpdateFarmDto } from "../dto/farm.dto";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { cacheService } from "../cache/cache.service";
import { resolveFarmCoordinates } from "../weather/fallback-weather.model";

function ownerFilter(user: AuthUser) {
  return user.role === "ADMIN" ? {} : { ownerId: user.id };
}

export const farmRepository = {
  listForUser(user: AuthUser) {
    return prisma.farm.findMany({
      where: ownerFilter(user),
      select: {
        id: true,
        name: true,
        location: true,
        latitude: true,
        longitude: true,
        areaAcres: true,
        soilType: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { crops: true, irrigations: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
  },

  findById(id: string) {
    return prisma.farm.findUnique({
      where: { id },
      include: {
        crops: {
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            name: true,
            season: true,
            plantingDate: true,
            expectedHarvestDate: true,
            status: true,
            farmId: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        irrigations: {
          where: { status: { in: ["SCHEDULED", "ACTIVE"] } },
          orderBy: { scheduledAt: "asc" },
          take: 5,
          select: {
            id: true,
            scheduledAt: true,
            durationMin: true,
            status: true,
            waterLiters: true,
            cropId: true,
          },
        },
        _count: { select: { crops: true } },
      },
    });
  },

  create(data: CreateFarmDto & { ownerId: string }) {
    const hasExplicitCoords =
      data.latitude != null && data.longitude != null;
    const inferred = resolveFarmCoordinates({
      latitude: data.latitude,
      longitude: data.longitude,
      location: data.location,
    });
    // Auto-fill only for known place names — avoid forcing default Vizag coords.
    const useInferred = !hasExplicitCoords && inferred.resolvedFrom === "location";
    return prisma.farm.create({
      data: {
        name: data.name,
        location: data.location,
        latitude: hasExplicitCoords
          ? data.latitude!
          : useInferred
            ? inferred.latitude
            : null,
        longitude: hasExplicitCoords
          ? data.longitude!
          : useInferred
            ? inferred.longitude
            : null,
        soilType: data.soilType,
        areaAcres: data.areaAcres,
        ownerId: data.ownerId,
      },
    });
  },

  update(id: string, data: UpdateFarmDto) {
    const inferred =
      data.location != null &&
      data.latitude === undefined &&
      data.longitude === undefined
        ? resolveFarmCoordinates({
            latitude: null,
            longitude: null,
            location: data.location,
          })
        : null;
    const useInferred = inferred?.resolvedFrom === "location";

    return prisma.farm.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.latitude !== undefined
          ? { latitude: data.latitude }
          : useInferred
            ? { latitude: inferred!.latitude }
            : {}),
        ...(data.longitude !== undefined
          ? { longitude: data.longitude }
          : useInferred
            ? { longitude: inferred!.longitude }
            : {}),
        ...(data.soilType !== undefined ? { soilType: data.soilType } : {}),
        ...(data.areaAcres !== undefined ? { areaAcres: data.areaAcres } : {}),
      },
    });
  },

  remove(id: string) {
    return prisma.farm.delete({ where: { id } });
  },
};

export const farmService = {
  list(user: AuthUser) {
    return farmRepository.listForUser(user);
  },

  async getById(id: string, user: AuthUser) {
    const farm = await farmRepository.findById(id);
    if (!farm) throw new AppError(404, "Farm not found");
    if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }
    return farm;
  },

  create(dto: CreateFarmDto, user: AuthUser) {
    return farmRepository.create({ ...dto, ownerId: user.id }).then(async (farm) => {
      await cacheService.invalidateAnalytics();
      return farm;
    });
  },

  async update(id: string, dto: UpdateFarmDto, user: AuthUser) {
    await this.getById(id, user);
    const farm = await farmRepository.update(id, dto);
    await cacheService.invalidateFarm(id);
    return farm;
  },

  async remove(id: string, user: AuthUser) {
    await this.getById(id, user);
    await farmRepository.remove(id);
    await cacheService.invalidateFarm(id);
  },
};
