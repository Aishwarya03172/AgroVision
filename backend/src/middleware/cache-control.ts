import type { Request, Response, NextFunction } from "express";

/**
 * Cache-Control for read-heavy authenticated GETs that are also Redis-cached.
 * private: responses are user/role scoped; max-age mirrors server TTL loosely.
 */
export function cacheControl(maxAgeSeconds: number) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader(
      "Cache-Control",
      `private, max-age=${maxAgeSeconds}, stale-while-revalidate=${Math.min(60, maxAgeSeconds)}`
    );
    next();
  };
}

/** Auth and mutation responses must never be stored by shared caches. */
export function noStoreCache(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  res.setHeader("Cache-Control", "no-store");
  next();
}
