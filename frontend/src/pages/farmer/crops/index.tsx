import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { Leaf, Pencil, Plus, Trash2 } from "lucide-react";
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
  useCreateCrop,
  useCrops,
  useDeleteCrop,
  useUpdateCrop,
} from "@/features/crop/hooks";
import { useFarms } from "@/features/farm/hooks";
import { selectClassName } from "@/lib/selectClassName";
import type { Crop, CropSeason, CropStatus } from "@/types/dashboard";
import { formatDate, formatNumber } from "@/utils/dashboard";

const SEASONS: CropSeason[] = ["KHARIF", "RABI", "ZAID", "PERENNIAL", "OTHER"];
const STATUSES: CropStatus[] = ["PLANTED", "GROWING", "HARVESTED", "FAILED"];

const cropSchema = z.object({
  name: z.string().trim().min(1, "Crop name is required").max(120),
  farmId: z.string().min(1, "Farm is required"),
  season: z.enum(["KHARIF", "RABI", "ZAID", "PERENNIAL", "OTHER"]),
  plantingDate: z.string().min(1, "Sowing date is required"),
  status: z.enum(["PLANTED", "GROWING", "HARVESTED", "FAILED"]),
  expectedHarvestDate: z.string().optional(),
});

type CropFormValues = z.infer<typeof cropSchema>;

function apiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { error?: { message?: string } })?.error
        ?.message ?? fallback
    );
  }
  return fallback;
}

function toDateInput(value?: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export function CropsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canMutate =
    user?.role === "FARMER" ||
    user?.role === "ADMIN" ||
    user?.role === "AGRONOMIST";

  const [farmFilter, setFarmFilter] = useState("");
  const farmsQuery = useFarms();
  const cropsQuery = useCrops(farmFilter || undefined);
  const createCrop = useCreateCrop();
  const updateCrop = useUpdateCrop();
  const deleteCrop = useDeleteCrop();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Crop | null>(null);
  const [deleting, setDeleting] = useState<Crop | null>(null);

  const farms = farmsQuery.data ?? [];
  const crops = cropsQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (crop: Crop) => {
    setEditing(crop);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Crops
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage crops registered on your farms.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {farms.length > 0 ? (
            <label className="block min-w-[12rem]">
              <span className="mb-1 block text-xs font-medium text-slate-500">
                Filter by farm
              </span>
              <select
                className={selectClassName}
                value={farmFilter}
                onChange={(e) => setFarmFilter(e.target.value)}
              >
                <option value="">All farms</option>
                {farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {canMutate ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreate}
              disabled={farms.length === 0}
            >
              Create crop
            </Button>
          ) : null}
        </div>
      </div>

      {farmsQuery.isLoading || cropsQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : farmsQuery.isError || cropsQuery.isError ? (
        <ErrorState
          title="Could not load crops"
          message="Check your connection and try again."
          onRetry={() => {
            void farmsQuery.refetch();
            void cropsQuery.refetch();
          }}
        />
      ) : farms.length === 0 ? (
        <EmptyState
          title="Create a farm first"
          description="Crops must belong to an existing farm."
          actionLabel="Go to Farms"
          onAction={() => navigate("/farms")}
          icon={<Leaf className="h-8 w-8" />}
        />
      ) : crops.length === 0 ? (
        <EmptyState
          title="No crops yet"
          description="Register a crop on one of your farms to track growth and harvest."
          actionLabel={canMutate ? "Create crop" : undefined}
          onAction={canMutate ? openCreate : undefined}
          icon={<Leaf className="h-8 w-8" />}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {crops.map((crop) => {
            const farm = farms.find((f) => f.id === crop.farmId);
            return (
              <Card key={crop.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
                        {crop.name}
                      </h2>
                      <p className="mt-0.5 truncate text-sm text-slate-500">
                        {crop.farm.name}
                        {farm ? ` · ${formatNumber(farm.areaAcres, 1)} acres` : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge tone="info">{crop.season}</Badge>
                        <Badge
                          tone={
                            crop.status === "FAILED"
                              ? "danger"
                              : crop.status === "HARVESTED"
                                ? "neutral"
                                : "success"
                          }
                        >
                          {crop.status}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        Sown {formatDate(crop.plantingDate)}
                        {crop.expectedHarvestDate
                          ? ` · Harvest ${formatDate(crop.expectedHarvestDate)}`
                          : ""}
                      </p>
                    </div>
                    {canMutate ? (
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Edit crop"
                          onClick={() => openEdit(crop)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Delete crop"
                          onClick={() => setDeleting(crop)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CropFormModal
        open={formOpen}
        crop={editing}
        farms={farms}
        loading={createCrop.isPending || updateCrop.isPending}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={async (values) => {
          const payload = {
            farmId: values.farmId,
            name: values.name,
            season: values.season,
            plantingDate: values.plantingDate,
            status: values.status,
            expectedHarvestDate: values.expectedHarvestDate?.trim()
              ? values.expectedHarvestDate
              : null,
          };
          try {
            if (editing) {
              await updateCrop.mutateAsync({ id: editing.id, payload });
              toast.success("Crop updated");
            } else {
              await createCrop.mutateAsync(payload);
              toast.success("Crop created");
            }
            setFormOpen(false);
            setEditing(null);
          } catch (error) {
            toast.error(
              apiErrorMessage(
                error,
                editing ? "Could not update crop" : "Could not create crop"
              )
            );
          }
        }}
      />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete crop"
        description={
          deleting
            ? `Permanently delete “${deleting.name}” from ${deleting.farm.name}?`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteCrop.isPending}
              onClick={async () => {
                if (!deleting) return;
                try {
                  await deleteCrop.mutateAsync(deleting.id);
                  toast.success("Crop deleted");
                  setDeleting(null);
                } catch (error) {
                  toast.error(apiErrorMessage(error, "Could not delete crop"));
                }
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Related irrigation or disease records for this crop may also be
          affected.
        </p>
      </Modal>
    </div>
  );
}

function CropFormModal({
  open,
  crop,
  farms,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  crop: Crop | null;
  farms: Array<{ id: string; name: string; areaAcres: number }>;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: CropFormValues) => Promise<void>;
}) {
  const defaults = useMemo<CropFormValues>(
    () => ({
      name: crop?.name ?? "",
      farmId: crop?.farmId ?? farms[0]?.id ?? "",
      season: crop?.season ?? "KHARIF",
      plantingDate: toDateInput(crop?.plantingDate) || new Date().toISOString().slice(0, 10),
      status: crop?.status ?? "PLANTED",
      expectedHarvestDate: toDateInput(crop?.expectedHarvestDate),
    }),
    [crop, farms]
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm<CropFormValues>({
    resolver: zodResolver(cropSchema),
    values: defaults,
  });

  const selectedFarmId = watch("farmId");
  const selectedFarm = farms.find((f) => f.id === selectedFarmId);

  return (
    <Modal
      open={open}
      onClose={() => {
        reset(defaults);
        onClose();
      }}
      title={crop ? "Edit crop" : "Create crop"}
      description="Each crop must belong to an existing farm."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={handleSubmit(async (values) => onSubmit(values))}
          >
            {crop ? "Save changes" : "Create crop"}
          </Button>
        </>
      }
    >
      <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
        <FormField label="Crop name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </FormField>
        <FormField label="Farm" htmlFor="farmId" error={errors.farmId?.message}>
          <select
            id="farmId"
            className={selectClassName}
            {...register("farmId")}
          >
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Area"
          htmlFor="area"
          hint="From the selected farm (crop area is tracked at farm level)"
        >
          <Input
            id="area"
            readOnly
            value={
              selectedFarm
                ? `${formatNumber(selectedFarm.areaAcres, 1)} acres`
                : "—"
            }
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            label="Season"
            htmlFor="season"
            error={errors.season?.message}
          >
            <select
              id="season"
              className={selectClassName}
              {...register("season")}
            >
              {SEASONS.map((season) => (
                <option key={season} value={season}>
                  {season}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Status"
            htmlFor="status"
            error={errors.status?.message}
          >
            <select
              id="status"
              className={selectClassName}
              {...register("status")}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            label="Sowing date"
            htmlFor="plantingDate"
            error={errors.plantingDate?.message}
          >
            <Input
              id="plantingDate"
              type="date"
              invalid={Boolean(errors.plantingDate)}
              {...register("plantingDate")}
            />
          </FormField>
          <FormField
            label="Expected harvest"
            htmlFor="expectedHarvestDate"
            hint="Optional"
          >
            <Input
              id="expectedHarvestDate"
              type="date"
              {...register("expectedHarvestDate")}
            />
          </FormField>
        </div>
        {farms.length === 0 ? (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            No farms available.{" "}
            <Link to="/farms" className="underline">
              Create a farm
            </Link>{" "}
            first.
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
