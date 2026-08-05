"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";

const CHANNELS = ["email", "sms", "push", "in_app"] as const;

interface NotificationLog {
  id: string;
  channel: (typeof CHANNELS)[number];
  recipient: string;
  template: string;
  status: "pending" | "sent" | "failed";
  sentAt: string | null;
  createdAt: string;
}

const QUERY_KEY = ["notifications"];

const STATUS_TONE: Record<NotificationLog["status"], "neutral" | "success" | "warning" | "danger"> = {
  pending: "warning",
  sent: "success",
  failed: "danger",
};

const sendSchema = z.object({
  channel: z.enum(CHANNELS),
  recipient: z.string().min(1).max(300),
  template: z.string().min(1).max(200),
  subject: z.string().optional(),
  body: z.string().optional(),
});
type SendValues = z.infer<typeof sendSchema>;

function SendDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<SendValues>({ resolver: zodResolver(sendSchema), defaultValues: { channel: "email" } });

  const onSubmit = async (values: SendValues) => {
    try {
      await apiFetch("/notifications", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} aria-hidden />
          Send notification
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send notification</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Channel</Label>
              <Controller
                control={control}
                name="channel"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHANNELS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recipient">Recipient</Label>
              <Input id="recipient" {...register("recipient")} placeholder="email, phone, or user id" />
              {errors.recipient ? <p className="text-xs text-red-500">{errors.recipient.message}</p> : null}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="template">Template</Label>
            <Input id="template" {...register("template")} />
            {errors.template ? <p className="text-xs text-red-500">{errors.template.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subject">Subject (optional, email only)</Label>
            <Input id="subject" {...register("subject")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="body">Body (optional)</Label>
            <Input id="body" {...register("body")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function NotificationsPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<NotificationLog[]>("/notifications") });

  return (
    <div>
      <PageHeader title="Notifications" description="Outbound notification log across all channels." action={<SendDialog />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(logs) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Channel</TableHead>
                <TableHead>Recipient</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{log.channel.replace(/_/g, " ")}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{log.recipient}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{log.template}</TableCell>
                  <TableCell>
                    <Badge tone={STATUS_TONE[log.status]}>{log.status}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{log.sentAt ? new Date(log.sentAt).toLocaleString() : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
