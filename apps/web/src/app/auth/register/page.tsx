"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input } from "@/components/ui/primitives";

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
        <Badge tone="terracotta">Join Community</Badge>
        <h1 className="font-editorial mt-3 text-3xl font-semibold text-[#1A1918]">
          Create your Claude Atlas account
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium text-[#5E5A54]">
            Full Name
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" required />
          </label>
          <label className="block text-xs font-medium text-[#5E5A54]">
            Username
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="priya_builds"
              className="mt-1"
              required
            />
          </label>
          <label className="block text-xs font-medium text-[#5E5A54]">
            Email
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" required />
          </label>
          <label className="block text-xs font-medium text-[#5E5A54]">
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

          {error && (
            <p className="rounded-lg border border-[#E8C5BB] bg-[#F7EAE6] p-3 text-xs text-[#9E3D26]">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#5E5A54]">
          Already registered?{" "}
          <Link href="/auth/signin" className="font-medium text-[#C2593F] underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
