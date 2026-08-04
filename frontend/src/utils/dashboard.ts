import type {
  DashboardAlert,
  DiseaseDetection,
  IrrigationDashboard,
  MarketPredictions,
} from "@/types/dashboard";

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function diseaseSeverity(
  detection: DiseaseDetection
): "critical" | "warning" | "info" {
  const healthy = detection.diseaseName.toLowerCase() === "healthy";
  if (healthy) return "info";
  if (detection.confidence >= 75) return "critical";
  if (detection.confidence >= 50) return "warning";
  return "info";
}

/** Derive operational alerts from live modules (no notifications HTTP API yet). */
export function buildDashboardAlerts(input: {
  diseases: DiseaseDetection[];
  irrigation?: IrrigationDashboard;
  predictions?: MarketPredictions | null;
}): DashboardAlert[] {
  const alerts: DashboardAlert[] = [];

  for (const d of input.diseases.slice(0, 8)) {
    if (d.diseaseName.toLowerCase() === "healthy") continue;
    const severity = diseaseSeverity(d);
    if (severity === "info") continue;
    alerts.push({
      id: `disease-${d.id}`,
      type: "disease",
      severity,
      title: `${d.diseaseName} on ${d.crop.name}`,
      message: `${d.confidence.toFixed(0)}% confidence · ${d.farm.name}`,
      createdAt: d.createdAt,
      unread: true,
    });
  }

  for (const item of input.irrigation?.today ?? []) {
    if (item.status === "CANCELLED" || item.status === "COMPLETED") continue;
    alerts.push({
      id: `irrigation-${item.id}`,
      type: "irrigation",
      severity: "warning",
      title: `Irrigation due today · ${item.farm.name}`,
      message: `${item.durationMin} min${item.crop ? ` · ${item.crop.name}` : ""}`,
      createdAt: item.scheduledAt,
      unread: true,
    });
  }

  const advice = input.predictions?.advice;
  if (advice && (advice.action === "SELL_NOW" || advice.action === "SELL_PARTIAL")) {
    alerts.push({
      id: `market-${input.predictions!.cropName}`,
      type: "market",
      severity: advice.action === "SELL_NOW" ? "critical" : "warning",
      title: `Market advice: ${advice.action.replaceAll("_", " ")}`,
      message: advice.summary,
      createdAt: input.predictions!.generatedAt,
      unread: true,
    });
  }

  return alerts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function statusTone(status: string) {
  switch (status) {
    case "GROWING":
    case "ACTIVE":
    case "UP":
    case "SELL_NOW":
      return "success";
    case "PLANTED":
    case "SCHEDULED":
    case "HOLD":
    case "FLAT":
      return "neutral";
    case "HARVESTED":
    case "COMPLETED":
    case "SELL_PARTIAL":
      return "info";
    case "FAILED":
    case "CANCELLED":
    case "DOWN":
    case "WAIT":
      return "danger";
    default:
      return "neutral";
  }
}
