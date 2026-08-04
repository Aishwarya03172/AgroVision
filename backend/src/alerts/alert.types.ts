export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL";

export type AlertType =
  | "WEATHER"
  | "MARKET"
  | "DISEASE"
  | "YIELD"
  | "HEALTH"
  | "CROP_RECOMMENDATION";

export type SmartAlert = {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export type AlertDraft = Omit<SmartAlert, "read">;
