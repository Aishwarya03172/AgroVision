import { prisma } from "../config/database";

/** @deprecated Prefer schemes/scheme.service */
export const schemeService = {
  list() {
    return prisma.scheme.findMany({
      orderBy: { lastUpdated: "desc" },
    });
  },
};
