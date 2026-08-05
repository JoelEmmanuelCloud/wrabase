"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { ZONE_TYPES } from "../constants";

interface Location {
  id: string;
  name: string;
  zoneType: string;
  areaSqm: string;
  parentLocationId: string | null;
}

const locationSchema = z.object({
  name: z.string().min(1).max(200),
  zoneType: z.enum(ZONE_TYPES),
  areaSqm: z.number().min(0),
  parentLocationId: z.string().optional(),
});
type LocationFormValues = z.infer<typeof locationSchema>;

function LocationFormDialog({ location, locations, onDone }: { location?: Location; locations: Location[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LocationFormValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      name: location?.name ?? "",
      zoneType: (location?.zoneType as (typeof ZONE_TYPES)[number]) ?? "main",
      areaSqm: location ? Number(location.areaSqm) : 0,
      parentLocationId: location?.parentLocationId ?? undefined,
    },
  });

  const onSubmit = async (values: LocationFormValues) => {
    try {
      if (location) {
        await apiFetch(`/locations/${location.id}`, { method: "PATCH", body: JSON.stringify(values) });
      } else {
        await apiFetch("/locations", { method: "POST", body: JSON.stringify(values) });
      }
      await queryClient.invalidateQueries({ queryKey: ["locations"] });
      setOpen(false);
      reset();
      onDone();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        {location ? (
          <Button variant="ghost" size="icon" aria-label="Edit location">
            <Pencil size={16} aria-hidden />
          </Button>
        ) : (
          <Button>
            <Plus size={16} aria-hidden />
            New location
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{location ? "Edit location" : "New location"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Zone type</Label>
            <Controller
              control={control}
              name="zoneType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ZONE_TYPES.map((zone) => (
                      <SelectItem key={zone} value={zone}>
                        {zone.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="areaSqm">Area (m²)</Label>
            <Input id="areaSqm" type="number" step="0.01" min="0" {...register("areaSqm", { valueAsNumber: true })} />
            {errors.areaSqm ? <p className="text-xs text-red-500">{errors.areaSqm.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Parent location</Label>
            <Controller
              control={control}
              name="parentLocationId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations
                      .filter((l) => l.id !== location?.id)
                      .map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function LocationsPage() {
  const query = useQuery({ queryKey: ["locations"], queryFn: () => apiFetch<Location[]>("/locations") });
  const locations = query.data ?? [];
  const nameById = new Map(locations.map((l) => [l.id, l.name]));

  return (
    <div>
      <PageHeader title="Locations" description="Warehouse zones and storage locations." action={<LocationFormDialog locations={locations} onDone={() => {}} />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(items) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Area (m²)</TableHead>
                <TableHead>Parent</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((loc) => (
                <TableRow key={loc.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{loc.name}</TableCell>
                  <TableCell>
                    <Badge tone="neutral">{loc.zoneType.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{loc.areaSqm}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {loc.parentLocationId ? nameById.get(loc.parentLocationId) ?? "—" : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <LocationFormDialog location={loc} locations={locations} onDone={() => {}} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
