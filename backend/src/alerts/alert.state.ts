import { cacheService } from "../cache/cache.service";

type UserAlertState = {
  readIds: string[];
  clearedIds: string[];
};

const memory = new Map<string, UserAlertState>();
const STATE_TTL_SECONDS = 7 * 24 * 60 * 60;

function cacheKey(userId: string) {
  return `agrovision:alerts:state:${userId}`;
}

function emptyState(): UserAlertState {
  return { readIds: [], clearedIds: [] };
}

export const alertState = {
  async get(userId: string): Promise<UserAlertState> {
    const cached = await cacheService.get<UserAlertState>(cacheKey(userId));
    if (cached) {
      memory.set(userId, cached);
      return cached;
    }
    return memory.get(userId) ?? emptyState();
  },

  async save(userId: string, state: UserAlertState) {
    const next = {
      readIds: [...new Set(state.readIds)].slice(-500),
      clearedIds: [...new Set(state.clearedIds)].slice(-500),
    };
    memory.set(userId, next);
    await cacheService.set(cacheKey(userId), next, STATE_TTL_SECONDS);
    return next;
  },

  async markRead(userId: string, alertId: string) {
    const state = await this.get(userId);
    if (!state.readIds.includes(alertId)) {
      state.readIds.push(alertId);
    }
    return this.save(userId, state);
  },

  async clearAll(userId: string, alertIds: string[]) {
    const state = await this.get(userId);
    for (const id of alertIds) {
      if (!state.clearedIds.includes(id)) state.clearedIds.push(id);
      if (!state.readIds.includes(id)) state.readIds.push(id);
    }
    return this.save(userId, state);
  },
};
