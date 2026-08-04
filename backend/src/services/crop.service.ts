import { prisma } from "../config/database";
import type { CreateCropDto, UpdateCropDto } from "../dto/farm.dto";
import type { AuthUser } from "../types/auth";
import { AppError } from "../utils/app-error";
import { cacheService } from "../cache/cache.service";

async function assertFarmAccess(farmId: string, user: AuthUser) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }
  return farm;
}

export const cropService = {
  async list(farmId: string | undefined, user: AuthUser) {
    return prisma.crop.findMany({
      where: {
        ...(farmId ? { farmId } : {}),
        ...(user.role === "ADMIN" ? {} : { farm: { ownerId: user.id } }),
      },
      select: {
        id: true,
        farmId: true,
        name: true,
        season: true,
        plantingDate: true,
        expectedHarvestDate: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        farm: { select: { id: true, name: true, location: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
  },

  async getById(id: string, user: AuthUser) {
    const crop = await prisma.crop.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true, location: true, ownerId: true } },
      },
    });
    if (!crop) throw new AppError(404, "Crop not found");
    if (user.role !== "ADMIN" && crop.farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }
    return crop;
  },

  async create(data: CreateCropDto, user: AuthUser) {
    await assertFarmAccess(data.farmId, user);

    const crop = await prisma.crop.create({
      data: {
        farmId: data.farmId,
        name: data.name,
        season: data.season,
        plantingDate: new Date(data.plantingDate),
        expectedHarvestDate: data.expectedHarvestDate
          ? new Date(data.expectedHarvestDate)
          : null,
        status: data.status ?? "PLANTED",
      },
      include: {
        farm: { select: { id: true, name: true, location: true } },
      },
    });
    await cacheService.invalidateCrops();
    return crop;
  },

  async update(id: string, data: UpdateCropDto, user: AuthUser) {
    await this.getById(id, user);
    if (data.farmId) {
      await assertFarmAccess(data.farmId, user);
    }

    const crop = await prisma.crop.update({
      where: { id },
      data: {
        ...(data.farmId !== undefined ? { farmId: data.farmId } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.season !== undefined ? { season: data.season } : {}),
        ...(data.plantingDate !== undefined
          ? { plantingDate: new Date(data.plantingDate) }
          : {}),
        ...(data.expectedHarvestDate !== undefined
          ? {
              expectedHarvestDate: data.expectedHarvestDate
                ? new Date(data.expectedHarvestDate)
                : null,
            }
          : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
      include: {
        farm: { select: { id: true, name: true, location: true } },
      },
    });
    await cacheService.invalidateCrops();
    return crop;
  },

  async remove(id: string, user: AuthUser) {
    await this.getById(id, user);
    await prisma.crop.delete({ where: { id } });
    await cacheService.invalidateCrops();
  },
};
