import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#E5DEC9] bg-[#FFFDF9] shadow-[0_1px_2px_rgba(26,25,24,0.04)]",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "terracotta" | "verified" | "warning";
}) {
  const tones = {
    neutral: "bg-[#F3EFE6] text-[#4A4640] border-[#E5DEC9]",
    terracotta: "bg-[#F7EAE6] text-[#9E3D26] border-[#E8C5BB]",
    verified: "bg-[#EAF4EE] text-[#265B3F] border-[#C5E0CF]",
    warning: "bg-[#FDF5E6] text-[#8B5A12] border-[#F0DCB4]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm text-[#1A1918] placeholder:text-[#8A8378] focus:border-[#C2593F] focus:outline-none focus:ring-2 focus:ring-[#C2593F]/20",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] p-3 text-sm text-[#1A1918] placeholder:text-[#8A8378] focus:border-[#C2593F] focus:outline-none focus:ring-2 focus:ring-[#C2593F]/20",
        className,
      )}
      {...props}
    />
  );
}
