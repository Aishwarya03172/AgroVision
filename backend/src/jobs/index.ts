/**
 * Background jobs (weather sync, market price refresh, irrigation reminders).
 * Replace with BullMQ / Agenda when Redis workers are enabled.
 */

export async function syncWeatherJob() {
  console.log("[job] syncWeatherJob — stub");
}

export async function syncMarketPricesJob() {
  const { marketService } = await import("../market/market.service");
  const crops = marketService.supportedCrops();
  for (const cropName of crops.slice(0, 5)) {
    try {
      await marketService.getPrices({ cropName, limit: 10 });
      console.log(`[job] synced market prices for ${cropName}`);
    } catch (error) {
      console.warn(
        `[job] market sync failed for ${cropName}:`,
        error instanceof Error ? error.message : error
      );
    }
  }
}

export async function irrigationReminderJob() {
  console.log("[job] irrigationReminderJob — stub");
}
