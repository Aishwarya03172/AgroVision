import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/auth/useAuth";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useCreateFarm,
  useDeleteFarm,
  useFarms,
  useUpdateFarm,
} from "@/features/farm/hooks";
import { selectClassName } from "@/lib/selectClassName";
import type { Farm, SoilType } from "@/types/dashboard";
import { formatNumber } from "@/utils/dashboard";

const SOIL_TYPES: SoilType[] = [
  "ALLUVIAL",
  "BLACK",
  "RED",
  "LATERITE",
  "SANDY",
  "LOAMY",
  "CLAYEY",
  "OTHER",
];

const farmSchema = z.object({
  name: z.string().trim().min(1, "Farm name is required").max(120),
  location: z.string().trim().min(1, "Location is required").max(200),
  areaAcres: z
    .string()
    .trim()
    .min(1, "Area is required")
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, {
      message: "Area must be greater than 0",
    }),
  soilType: z.enum([
    "ALLUVIAL",
    "BLACK",
    "RED",
    "LATERITE",
    "SANDY",
    "LOAMY",
    "CLAYEY",
    "OTHER",
  ]),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
});

type FarmFormValues = z.infer<typeof farmSchema>;

function apiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { error?: { message?: string } })?.error
        ?.message ?? fallback
    );
  }
  return fallback;
}

function parseOptionalCoord(value: string | undefined, min: number, max: number) {
  if (value == null || value.trim() === "") return null;
  const n = Number(value);
  if (Number.isNaN(n) || n < min || n > max) return null;
  return n;
}

export function FarmsPage() {
  const { user } = useAuth();
  const canMutate = user?.role === "FARMER" || user?.role === "ADMIN";
  const farmsQuery = useFarms();
  const createFarm = useCreateFarm();
  const updateFarm = useUpdateFarm();
  const deleteFarm = useDeleteFarm();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Farm | null>(null);
  const [deleting, setDeleting] = useState<Farm | null>(null);

  const farms = farmsQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (farm: Farm) => {
    setEditing(farm);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Farms
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your registered farms and field details.
          </p>
        </div>
        {canMutate ? (
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Create farm
          </Button>
        ) : null}
      </div>

      {farmsQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : farmsQuery.isError ? (
        <ErrorState
          title="Could not load farms"
          message="Check your connection and try again."
          onRetry={() => void farmsQuery.refetch()}
        />
      ) : farms.length === 0 ? (
        <EmptyState
          title="No farms yet"
          description="Create your first farm to unlock weather, crops, and insights."
          actionLabel={canMutate ? "Create farm" : undefined}
          onAction={canMutate ? openCreate : undefined}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {farms.map((farm) => (
            <Card key={farm.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
                      {farm.name}
                    </h2>
                    <p className="mt-0.5 truncate text-sm text-slate-500">
                      {farm.location}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone="info">{farm.soilType}</Badge>
                      <span className="text-xs text-slate-500">
                        {formatNumber(farm.areaAcres, 1)} acres ·{" "}
                        {farm._count.crops} crops
                      </span>
                    </div>
                    {farm.latitude != null && farm.longitude != null ? (
                      <p className="mt-2 text-xs text-slate-400">
                        {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                        No coordinates — weather unavailable
                      </p>
                    )}
                  </div>
                  {canMutate ? (
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Edit farm"
                        onClick={() => openEdit(farm)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete farm"
                        onClick={() => setDeleting(farm)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FarmFormModal
        open={formOpen}
        farm={editing}
        loading={createFarm.isPending || updateFarm.isPending}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={async (values) => {
          const lat = values.latitude?.trim();
          const lng = values.longitude?.trim();
          if (lat && (Number.isNaN(Number(lat)) || Number(lat) < -90 || Number(lat) > 90)) {
            toast.error("Latitude must be between -90 and 90");
            return;
          }
          if (
            lng &&
            (Number.isNaN(Number(lng)) || Number(lng) < -180 || Number(lng) > 180)
          ) {
            toast.error("Longitude must be between -180 and 180");
            return;
          }
          const payload = {
            name: values.name,
            location: values.location,
            soilType: values.soilType,
            areaAcres: Number(values.areaAcres),
            latitude: parseOptionalCoord(values.latitude, -90, 90),
            longitude: parseOptionalCoord(values.longitude, -180, 180),
          };
          try {
            if (editing) {
              await updateFarm.mutateAsync({ id: editing.id, payload });
              toast.success("Farm updated");
            } else {
              await createFarm.mutateAsync(payload);
              toast.success("Farm created");
            }
            setFormOpen(false);
            setEditing(null);
          } catch (error) {
            toast.error(
              apiErrorMessage(
                error,
                editing ? "Could not update farm" : "Could not create farm"
              )
            );
          }
        }}
      />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete farm"
        description={
          deleting
            ? `Permanently delete “${deleting.name}”? This cannot be undone.`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteFarm.isPending}
              onClick={async () => {
                if (!deleting) return;
                try {
                  await deleteFarm.mutateAsync(deleting.id);
                  toast.success("Farm deleted");
                  setDeleting(null);
                } catch (error) {
                  toast.error(apiErrorMessage(error, "Could not delete farm"));
                }
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Crops and related records for this farm may also be removed depending
          on backend rules.
        </p>
      </Modal>
    </div>
  );
}

function FarmFormModal({
  open,
  farm,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  farm: Farm | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: FarmFormValues) => Promise<void>;
}) {
  const defaults = useMemo<FarmFormValues>(
    () => ({
      name: farm?.name ?? "",
      location: farm?.location ?? "",
      areaAcres: farm ? String(farm.areaAcres) : "1",
      soilType: farm?.soilType ?? "LOAMY",
      latitude: farm?.latitude != null ? String(farm.latitude) : "",
      longitude: farm?.longitude != null ? String(farm.longitude) : "",
    }),
    [farm]
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FarmFormValues>({
    resolver: zodResolver(farmSchema),
    values: defaults,
  });

  return (
    <Modal
      open={open}
      onClose={() => {
        reset(defaults);
        onClose();
      }}
      title={farm ? "Edit farm" : "Create farm"}
      description="Fields marked required are needed for dashboard insights."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={handleSubmit(async (values) => onSubmit(values))}
          >
            {farm ? "Save changes" : "Create farm"}
          </Button>
        </>
      }
    >
      <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
        <FormField label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </FormField>
        <FormField
          label="Location"
          htmlFor="location"
          error={errors.location?.message}
        >
          <Input
            id="location"
            invalid={Boolean(errors.location)}
            {...register("location")}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            label="Area (acres)"
            htmlFor="areaAcres"
            error={errors.areaAcres?.message}
          >
            <Input
              id="areaAcres"
              type="number"
              step="0.1"
              min="0.1"
              invalid={Boolean(errors.areaAcres)}
              {...register("areaAcres")}
            />
          </FormField>
          <FormField
            label="Soil type"
            htmlFor="soilType"
            error={errors.soilType?.message}
          >
            <select
              id="soilType"
              className={selectClassName}
              {...register("soilType")}
            >
              {SOIL_TYPES.map((soil) => (
                <option key={soil} value={soil}>
                  {soil}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            label="Latitude"
            htmlFor="latitude"
            hint="Optional — enables weather"
            error={errors.latitude?.message}
          >
            <Input
              id="latitude"
              type="number"
              step="any"
              {...register("latitude")}
            />
          </FormField>
          <FormField
            label="Longitude"
            htmlFor="longitude"
            hint="Optional — enables weather"
            error={errors.longitude?.message}
          >
            <Input
              id="longitude"
              type="number"
              step="any"
              {...register("longitude")}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
