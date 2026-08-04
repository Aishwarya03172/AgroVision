import { useEffect, useMemo, useState, type ReactNode } from "react";
import axios from "axios";
import {
  Activity,
  Bug,
  LineChart,
  Sparkles,
  Wheat,
} from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCrops } from "@/features/crop/hooks";
import { useFarms } from "@/features/farm/hooks";
import {
  useDetectCropDisease,
  useFarmHealthScore,
  usePredictDiseaseRisk,
  usePredictMarketForecast,
  usePredictYield,
} from "@/features/predictions/hooks";
import type {
  DiseaseRiskPrediction,
  MarketForecastPrediction,
  YieldPrediction,
} from "@/features/predictions/api";
import { selectClassName } from "@/lib/selectClassName";
import { formatNumber } from "@/utils/dashboard";

function apiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { error?: { message?: string } })?.error
        ?.message ?? fallback
    );
  }
  return fallback;
}

function severityTone(
  severity: string
): "success" | "warning" | "danger" | "neutral" {
  if (severity === "LOW") return "success";
  if (severity === "MEDIUM") return "warning";
  if (severity === "HIGH" || severity === "CRITICAL") return "danger";
  return "neutral";
}

export function AiPredictionsPage() {
  const farmsQuery = useFarms();
  const farms = farmsQuery.data ?? [];
  const [farmId, setFarmId] = useState("");

  useEffect(() => {
    if (!farmId && farms[0]?.id) setFarmId(farms[0].id);
  }, [farmId, farms]);

  const cropsQuery = useCrops(farmId || undefined);
  const crops = cropsQuery.data ?? [];
  const [cropId, setCropId] = useState("");

  useEffect(() => {
    if (!crops.length) {
      setCropId("");
      return;
    }
    if (!crops.some((c) => c.id === cropId)) {
      setCropId(crops[0].id);
    }
  }, [crops, cropId]);

  const selectedFarm = farms.find((f) => f.id === farmId);
  const selectedCrop = crops.find((c) => c.id === cropId);

  const canRun = Boolean(farmId && cropId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          AI Predictions
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Yield, disease risk, market forecast, and farm health insights.
        </p>
      </div>

      {farmsQuery.isLoading ? (
        <Skeleton className="h-24 w-full rounded-2xl" />
      ) : farmsQuery.isError ? (
        <ErrorState
          title="Could not load farms"
          onRetry={() => void farmsQuery.refetch()}
        />
      ) : farms.length === 0 ? (
        <EmptyState
          title="No farms yet"
          description="Create a farm and crop before running AI predictions."
        />
      ) : (
        <>
          <Card>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-500">
                  Farm
                </span>
                <select
                  className={selectClassName}
                  value={farmId}
                  onChange={(e) => setFarmId(e.target.value)}
                >
                  {farms.map((farm) => (
                    <option key={farm.id} value={farm.id}>
                      {farm.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-500">
                  Crop
                </span>
                <select
                  className={selectClassName}
                  value={cropId}
                  onChange={(e) => setCropId(e.target.value)}
                  disabled={cropsQuery.isLoading || crops.length === 0}
                >
                  {crops.length === 0 ? (
                    <option value="">No crops on this farm</option>
                  ) : (
                    crops.map((crop) => (
                      <option key={crop.id} value={crop.id}>
                        {crop.name} · {crop.status}
                      </option>
                    ))
                  )}
                </select>
              </label>
            </CardContent>
          </Card>

          {!canRun ? (
            <EmptyState
              title="Select a crop"
              description={
                selectedFarm
                  ? `Add a crop on “${selectedFarm.name}” to unlock predictions.`
                  : "Choose a farm and crop to continue."
              }
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <YieldSection farmId={farmId} cropId={cropId} />
              <DiseaseSection
                farmId={farmId}
                cropId={cropId}
                cropName={selectedCrop?.name}
              />
              <MarketSection farmId={farmId} cropId={cropId} />
              <HealthSection farmId={farmId} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function YieldSection({
  farmId,
  cropId,
}: {
  farmId: string;
  cropId: string;
}) {
  const predict = usePredictYield();
  const [result, setResult] = useState<YieldPrediction | null>(null);

  useEffect(() => {
    setResult(null);
    predict.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when selection changes
  }, [farmId, cropId]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Wheat className="h-4 w-4 text-emerald-700" />
              Yield Prediction
            </CardTitle>
            <CardDescription>
              Estimate expected harvest for the selected crop.
            </CardDescription>
          </div>
          <Button
            size="sm"
            loading={predict.isPending}
            onClick={async () => {
              try {
                const data = await predict.mutateAsync({ farmId, cropId });
                setResult(data);
              } catch {
                setResult(null);
              }
            }}
          >
            Predict Yield
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {predict.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : predict.isError ? (
          <ErrorBanner message={apiErrorMessage(predict.error, "Yield prediction failed")} />
        ) : !result ? (
          <p className="text-sm text-slate-500">
            Choose farm & crop, then run Predict Yield.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <Metric
                label="Expected yield"
                value={`${formatNumber(result.expectedYield, 1)}`}
              />
              <Metric label="Unit" value={result.yieldUnit} />
              <Metric
                label="Confidence"
                value={`${formatNumber(result.confidence, 0)}%`}
              />
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Prediction factors
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {result.factors.map((factor) => (
                  <li key={factor}>{factor}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DiseaseSection({
  farmId,
  cropId,
  cropName,
}: {
  farmId: string;
  cropId: string;
  cropName?: string;
}) {
  const detect = useDetectCropDisease();
  const risk = usePredictDiseaseRisk();
  const [image, setImage] = useState<File | null>(null);
  const [result, setResult] = useState<DiseaseRiskPrediction | null>(null);
  const [source, setSource] = useState<"image" | "risk" | null>(null);

  useEffect(() => {
    setResult(null);
    setSource(null);
    setImage(null);
    detect.reset();
    risk.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId, cropId]);

  const running = detect.isPending || risk.isPending;

  const run = async () => {
    setResult(null);
    setSource(null);
    if (image) {
      try {
        const detection = await detect.mutateAsync({
          cropId,
          farmId,
          image,
        });
        const severity =
          detection.confidence >= 80
            ? ("HIGH" as const)
            : detection.confidence >= 55
              ? ("MEDIUM" as const)
              : ("LOW" as const);
        setResult({
          disease: detection.diseaseName,
          confidence: detection.confidence,
          severity,
          treatment: [
            detection.organicTreatment,
            detection.chemicalTreatment,
          ]
            .filter(Boolean)
            .join(" · "),
          prevention: detection.prevention,
        });
        setSource("image");
        return;
      } catch {
        // fall through to disease-risk
      }
    }

    try {
      const data = await risk.mutateAsync({ farmId, cropId });
      setResult(data);
      setSource("risk");
    } catch {
      setResult(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-rose-600" />
              Disease Risk
            </CardTitle>
            <CardDescription>
              Upload a crop image, or fall back to weather-based risk.
            </CardDescription>
          </div>
          <Button size="sm" loading={running} onClick={() => void run()}>
            Analyze
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            Crop image {cropName ? `(${cropName})` : ""}
          </span>
          <Input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] ?? null)}
          />
        </label>

        {running ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detect.isError && risk.isError ? (
          <ErrorBanner
            message={apiErrorMessage(
              risk.error ?? detect.error,
              "Disease analysis failed"
            )}
          />
        ) : !result ? (
          <p className="text-sm text-slate-500">
            Upload an image and click Analyze. If image detection fails, risk
            prediction runs automatically.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={severityTone(result.severity)}>
                {result.severity}
              </Badge>
              {source ? (
                <Badge tone="info">
                  {source === "image" ? "Image detection" : "Risk model"}
                </Badge>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Metric label="Disease" value={result.disease} />
              <Metric
                label="Confidence"
                value={`${formatNumber(result.confidence, 0)}%`}
              />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                Treatment:
              </span>{" "}
              {result.treatment}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                Prevention:
              </span>{" "}
              {result.prevention}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MarketSection({
  farmId,
  cropId,
}: {
  farmId: string;
  cropId: string;
}) {
  const predict = usePredictMarketForecast();
  const [result, setResult] = useState<MarketForecastPrediction | null>(null);

  useEffect(() => {
    setResult(null);
    predict.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId, cropId]);

  const trendTone = useMemo(() => {
    if (!result) return "neutral" as const;
    const trend = result.trend?.toUpperCase();
    if (trend === "UP") return "success" as const;
    if (trend === "DOWN") return "danger" as const;
    return "neutral" as const;
  }, [result]);

  const trendLabel = useMemo(() => {
    if (!result?.trend) return "—";
    const t = result.trend.toUpperCase();
    if (t === "FLAT" || t === "STABLE") return "Stable";
    if (t === "UP") return "Up";
    if (t === "DOWN") return "Down";
    return result.trend;
  }, [result]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="h-4 w-4 text-amber-600" />
              Market Forecast
            </CardTitle>
            <CardDescription>
              Near-term price outlook and selling advice.
            </CardDescription>
          </div>
          <Button
            size="sm"
            loading={predict.isPending}
            onClick={async () => {
              try {
                const data = await predict.mutateAsync({ farmId, cropId });
                setResult(data);
              } catch {
                // Backend should always return a forecast; keep prior result if any.
              }
            }}
          >
            Forecast
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {predict.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : !result ? (
          <p className="text-sm text-slate-500">
            Run Forecast to load current vs predicted prices.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric
                label="Crop"
                value={result.crop || result.cropName || "—"}
              />
              <Metric
                label="Current Price"
                value={`₹${formatNumber(result.currentPrice, 0)} / quintal`}
              />
              <Metric
                label="Trend"
                value={trendLabel}
                badge={<Badge tone={trendTone}>{trendLabel}</Badge>}
              />
              <Metric
                label="Confidence"
                value={`${formatNumber(result.confidence, 0)}%`}
              />
              <Metric
                label="Forecast Period"
                value={result.forecastPeriod || "30 days"}
              />
              <Metric
                label="Data Source"
                value={result.source || "AI historical estimate"}
              />
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                Recommendation
              </p>
              <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-200">
                {result.recommendation}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HealthSection({ farmId }: { farmId: string }) {
  const [enabled, setEnabled] = useState(false);
  const health = useFarmHealthScore(farmId, enabled);

  useEffect(() => {
    setEnabled(false);
  }, [farmId]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-600" />
              Farm Health Score
            </CardTitle>
            <CardDescription>
              Composite score across yield, disease, weather, and market.
            </CardDescription>
          </div>
          <Button
            size="sm"
            loading={health.isFetching}
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => setEnabled(true)}
          >
            Score farm
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!enabled ? (
          <p className="text-sm text-slate-500">
            Click Score farm to compute the health score.
          </p>
        ) : health.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : health.isError ? (
          <ErrorBanner
            message={apiErrorMessage(health.error, "Health score failed")}
          />
        ) : !health.data ? (
          <EmptyState title="No score available" />
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Overall farm score
              </p>
              <p className="mt-1 text-4xl font-bold text-slate-900 dark:text-white">
                {formatNumber(
                  health.data.farmScore ?? health.data.overallScore ?? 0,
                  0
                )}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ScoreBar label="Yield" value={health.data.yieldScore} />
              <ScoreBar label="Disease" value={health.data.diseaseScore} />
              <ScoreBar label="Weather" value={health.data.weatherScore} />
              <ScoreBar label="Market" value={health.data.marketScore} />
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                AI recommendation
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {health.data.recommendation ??
                  health.data.recommendations?.[0] ??
                  "No recommendation available."}
              </p>
              {(health.data.recommendations?.length ?? 0) > 1 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {health.data.recommendations!.slice(1).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-0.5 flex items-center gap-2">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
          {value}
        </p>
        {badge}
      </div>
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-500">{label}</span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          {formatNumber(value, 0)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-600"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
      {message}
    </div>
  );
}
