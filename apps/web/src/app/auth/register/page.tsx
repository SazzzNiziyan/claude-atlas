"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { AlertBanner, Badge, Card, Input } from "@/components/ui/primitives";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, username, email, password }),
    });
    const data = await res.json();
    setBusy(false);

    if (!res.ok) {
      setError(data.error ?? "Registration failed.");
      return;
    }
    router.push("/auth/signin");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-8">
        <Link href="/" aria-label="Claude Atlas home" className="mb-4 inline-flex items-center">
          <BrandLogo size={32} />
        </Link>
        <div>
          <Badge tone="terracotta">Join Community</Badge>
        </div>
        <h1 className="font-editorial mt-3 text-3xl font-semibold text-ink">
          Create your Claude Atlas account
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium text-ink-muted">
            Full Name
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" required />
          </label>
          <label className="block text-xs font-medium text-ink-muted">
            Username
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="priya_builds"
              className="mt-1"
              required
            />
          </label>
          <label className="block text-xs font-medium text-ink-muted">
            Email
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" required />
          </label>
          <label className="block text-xs font-medium text-ink-muted">
            Password (min 8 chars)
            <Input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1"
              required
            />
          </label>

          {error && <AlertBanner tone="danger">{error}</AlertBanner>}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Already registered?{" "}
          <Link href="/auth/signin" className="font-medium text-accent-text underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
