"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CaseDetail, StageRef } from "./types";

interface UserOption {
  id: string;
  name: string;
}

function useInvalidateCase(caseId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["case", caseId] });
}

const commentSchema = z.object({ comment: z.string().max(2000).optional() });

export function ApproveDialog({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof commentSchema>>({ resolver: zodResolver(commentSchema) });

  const onSubmit = async (values: z.infer<typeof commentSchema>) => {
    try {
      await apiFetch(`/cases/${caseId}/approve`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Approve</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve this stage</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="comment">Comment (optional)</Label>
            <Input id="comment" {...register("comment")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Approving…" : "Approve"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const branchSchema = z.object({ answer: z.enum(["yes", "no"]), comment: z.string().max(2000).optional() });

export function BranchDialog({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof branchSchema>>({ resolver: zodResolver(branchSchema), defaultValues: { answer: "yes" } });

  const onSubmit = async (values: z.infer<typeof branchSchema>) => {
    try {
      await apiFetch(`/cases/${caseId}/branch`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Branch decision</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose a branch</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Answer</Label>
            <Controller
              control={control}
              name="answer"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="comment">Comment (optional)</Label>
            <Input id="comment" {...register("comment")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting…" : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const returnSchema = z.object({ targetStageId: z.string().uuid(), reason: z.string().min(1).max(2000) });

export function ReturnDialog({ caseFile }: { caseFile: CaseDetail }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseFile.id);
  const templateQuery = useQuery({
    queryKey: ["workflow-template", caseFile.template.id],
    queryFn: () => apiFetch<{ Stage: StageRef[] }>(`/workflow-templates/${caseFile.template.id}`),
    enabled: open,
  });
  const earlierStages = (templateQuery.data?.Stage ?? []).filter(
    (stage) => stage.sequence < (caseFile.currentStage?.sequence ?? Infinity),
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof returnSchema>>({ resolver: zodResolver(returnSchema) });

  const onSubmit = async (values: z.infer<typeof returnSchema>) => {
    try {
      await apiFetch(`/cases/${caseFile.id}/return`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Return</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Return to an earlier stage</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target stage</Label>
            <Controller
              control={control}
              name="targetStageId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a stage…" />
                  </SelectTrigger>
                  <SelectContent>
                    {earlierStages.map((stage) => (
                      <SelectItem key={stage.id} value={stage.id}>
                        Stage {stage.sequence} — {stage.stageType.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" {...register("reason")} />
            {errors.reason ? <p className="text-xs text-red-500">{errors.reason.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Returning…" : "Return"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const forwardSchema = z.object({ targetUserId: z.string().uuid(), comment: z.string().max(2000).optional() });

export function ForwardDialog({ caseId, users }: { caseId: string; users: UserOption[] }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof forwardSchema>>({ resolver: zodResolver(forwardSchema) });

  const onSubmit = async (values: z.infer<typeof forwardSchema>) => {
    try {
      await apiFetch(`/cases/${caseId}/forward`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Forward</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Forward to a colleague</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Send to</Label>
            <Controller
              control={control}
              name="targetUserId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a person…" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="comment">Comment (optional)</Label>
            <Input id="comment" {...register("comment")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Forwarding…" : "Forward"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const followerSchema = z.object({ userId: z.string().uuid() });

export function AddFollowerDialog({ caseId, users }: { caseId: string; users: UserOption[] }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof followerSchema>>({ resolver: zodResolver(followerSchema) });

  const onSubmit = async (values: z.infer<typeof followerSchema>) => {
    try {
      await apiFetch(`/cases/${caseId}/followers`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Add follower
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a follower</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Person</Label>
            <Controller
              control={control}
              name="userId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a person…" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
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
              {isSubmitting ? "Adding…" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const unfreezeRequestSchema = z.object({ reason: z.string().min(1).max(2000) });

export function UnfreezeRequestDialog({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof unfreezeRequestSchema>>({ resolver: zodResolver(unfreezeRequestSchema) });

  const onSubmit = async (values: z.infer<typeof unfreezeRequestSchema>) => {
    try {
      await apiFetch(`/cases/${caseId}/unfreeze-request`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Request unfreeze
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request budget unfreeze</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" {...register("reason")} />
            {errors.reason ? <p className="text-xs text-red-500">{errors.reason.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Requesting…" : "Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UnfreezeApproveButton({ caseId }: { caseId: string }) {
  const invalidate = useInvalidateCase(caseId);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/cases/${caseId}/unfreeze-approve`, { method: "POST" });
      await invalidate();
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={onClick} disabled={loading}>
        {loading ? "Approving…" : "Approve unfreeze"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

export function RequesterSignButton({ caseId }: { caseId: string }) {
  const invalidate = useInvalidateCase(caseId);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/cases/${caseId}/requester-sign`, { method: "POST" });
      await invalidate();
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={onClick} disabled={loading}>
        {loading ? "Signing…" : "Requester sign"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

const referenceInfoSchema = z.object({
  customerCode: z.string().max(200).optional(),
  customerReference: z.string().max(200).optional(),
  customerProject: z.string().max(200).optional(),
  internalReference: z.string().max(200).optional(),
  blNumber: z.string().max(200).optional(),
});

export function ReferenceInfoDialog({ caseFile }: { caseFile: CaseDetail }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseFile.id);
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<z.infer<typeof referenceInfoSchema>>({
    resolver: zodResolver(referenceInfoSchema),
    defaultValues: {
      customerCode: caseFile.customerCode ?? "",
      customerReference: caseFile.customerReference ?? "",
      customerProject: caseFile.customerProject ?? "",
      internalReference: caseFile.internalReference ?? "",
      blNumber: caseFile.blNumber ?? "",
    },
  });

  const onSubmit = async (values: z.infer<typeof referenceInfoSchema>) => {
    try {
      await apiFetch(`/cases/${caseFile.id}/reference-info`, { method: "PATCH", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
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
        <Button variant="ghost" size="sm">
          Edit reference info
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reference info</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="customerCode">Customer code</Label>
            <Input id="customerCode" {...register("customerCode")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="customerReference">Customer reference</Label>
            <Input id="customerReference" {...register("customerReference")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="customerProject">Customer project</Label>
            <Input id="customerProject" {...register("customerProject")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="internalReference">Internal reference</Label>
            <Input id="internalReference" {...register("internalReference")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="blNumber">BL number</Label>
            <Input id="blNumber" {...register("blNumber")} />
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
