import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "./actions";

export default async function OpsLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-fg)]">Platform ops console</h1>
          <p className="mt-1 text-sm text-[var(--color-fg-muted)]">Internal use only.</p>
        </div>
        <form action={loginAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">Ops password</Label>
            <Input id="password" name="password" type="password" autoFocus required />
          </div>
          {error ? <p className="text-sm text-red-500">Incorrect password.</p> : null}
          <Button type="submit" className="w-full">
            Log in
          </Button>
        </form>
      </div>
    </div>
  );
}
