"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input } from "@/components/ui/primitives";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setBusy(false);

    if (res?.error) {
      setError("Invalid email or password (or database unreachable).");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-8">
        <Badge tone="terracotta">Account Access</Badge>
        <h1 className="font-editorial mt-3 text-3xl font-semibold text-[#1A1918]">
          Sign in to Claude Atlas
        </h1>
        <p className="mt-2 text-sm text-[#5E5A54]">
          Access bookmarks, learning progress, marketplace submissions, and moderation queues.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium text-[#5E5A54]">
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contributor@claudeatlas.local"
              className="mt-1"
              required
            />
          </label>
          <label className="block text-xs font-medium text-[#5E5A54]">
            Password
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1"
              required
            />
          </label>

          {error && (
            <p className="rounded-lg border border-[#E8C5BB] bg-[#F7EAE6] p-3 text-xs text-[#9E3D26]">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#5E5A54]">
          New to Claude Atlas?{" "}
          <Link href="/auth/register" className="font-medium text-[#C2593F] underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
