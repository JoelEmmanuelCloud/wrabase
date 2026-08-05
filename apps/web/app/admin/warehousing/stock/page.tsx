"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { ZONE_TYPES } from "../constants";

interface StoredItem {
  id: string;
  productId: string;
  qty: string;
  customerPoRef: string | null;
  dangerous: boolean;
  temperatureSensitive: boolean;
  critical: boolean;
  osd: boolean;
  receivedAt: string;
  dispatchedAt: string | null;
  location: { name: string; zoneType: string };
  tenantCustomer: { name: string };
}

interface OptionEntity {
  id: string;
  name: string;
}

function flags(item: StoredItem) {
  const list: string[] = [];
  if (item.dangerous) list.push("Dangerous");
  if (item.temperatureSensitive) list.push("Temp");
  if (item.critical) list.push("Critical");
  if (item.osd) list.push("OS&D");
  return list;
}

export default function StockPage() {
  const [customer, setCustomer] = useState<string>();
  const [zoneType, setZoneType] = useState<string>();
  const [inStockOnly, setInStockOnly] = useState(true);

  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  const params = new URLSearchParams();
  if (customer) params.set("customer", customer);
  if (zoneType) params.set("zoneType", zoneType);
  const queryString = params.toString();

  const query = useQuery({
    queryKey: ["stock", customer, zoneType],
    queryFn: () => apiFetch<StoredItem[]>(`/stock${queryString ? `?${queryString}` : ""}`),
  });

  return (
    <div>
      <PageHeader title="Stock" description="Items currently and historically stored across your warehouse." />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Select value={customer ?? "__all"} onValueChange={(v) => setCustomer(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Customer" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All customers</SelectItem>
            {(customersQuery.data ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={zoneType ?? "__all"} onValueChange={(v) => setZoneType(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Zone" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All zones</SelectItem>
            {ZONE_TYPES.map((zone) => (
              <SelectItem key={zone} value={zone}>
                {zone.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch id="inStockOnly" checked={inStockOnly} onCheckedChange={setInStockOnly} />
          <Label htmlFor="inStockOnly">In stock only</Label>
        </div>
      </div>

      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(items) => {
          const filtered = inStockOnly ? items.filter((item) => !item.dispatchedAt) : items;
          return filtered.length === 0 ? (
            <p className="py-12 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-[var(--color-fg)]">{item.productId}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{item.tenantCustomer.name}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{item.location.name}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{item.qty}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {flags(item).map((flag) => (
                          <Badge key={flag} tone="warning">
                            {flag}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.dispatchedAt ? <Badge tone="neutral">dispatched</Badge> : <Badge tone="success">in stock</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
