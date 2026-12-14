"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { AlertBanner, Badge, Card, Input } from "@/components/ui/primitives";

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
        <Link href="/" aria-label="Claude Atlas home" className="mb-4 inline-flex items-center">
          <BrandLogo size={32} />
        </Link>
        <div>
          <Badge tone="terracotta">Account Access</Badge>
        </div>
        <h1 className="font-editorial mt-3 text-3xl font-semibold text-ink">
          Sign in to Claude Atlas
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Access bookmarks, learning progress, marketplace submissions, and moderation queues.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium text-ink-muted">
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
          <label className="block text-xs font-medium text-ink-muted">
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

          {error && <AlertBanner tone="danger">{error}</AlertBanner>}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          New to Claude Atlas?{" "}
          <Link href="/auth/register" className="font-medium text-accent-text underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
