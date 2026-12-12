"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

export function CodeBlock({
  code,
  language = "shell",
  label,
}: {
  code: string;
  language?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-code text-code-ink">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-[#C7C1B8]">
        <span className="inline-flex items-center gap-2 font-medium">
          <Terminal className="h-3.5 w-3.5 text-[#E58B6B]" aria-hidden="true" />
          {label ?? language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-[#E6DFD5] transition-colors hover:bg-white/10 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#8CD4AB]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="font-mono-code overflow-x-auto p-4 text-xs leading-6 text-code-ink">
        <code>{code}</code>
      </pre>
    </div>
  );
}
