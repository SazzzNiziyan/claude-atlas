"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/primitives";

const MODELS = {
  sonnet: { name: "Claude Sonnet 4.5", inputPer1M: 3.0, cachedPer1M: 0.3, outputPer1M: 15.0 },
  haiku: { name: "Claude Haiku 4.5", inputPer1M: 0.8, cachedPer1M: 0.08, outputPer1M: 4.0 },
} as const;

export function TokenCostCalculator() {
  const [modelKey, setModelKey] = useState<"sonnet" | "haiku">("sonnet");
  const [staticPrefixTokens, setStaticPrefixTokens] = useState(4000);
  const [dynamicTokens, setDynamicTokens] = useState(600);
  const [outputTokens, setOutputTokens] = useState(500);
  const [requestsPerDay, setRequestsPerDay] = useState(1000);
  const [cacheHitRate, setCacheHitRate] = useState(85);
  const [temperature, setTemperature] = useState(0.2);

  const metrics = useMemo(() => {
    const m = MODELS[modelKey];
    const uncachedDaily =
      requestsPerDay *
      (((staticPrefixTokens + dynamicTokens) / 1_000_000) * m.inputPer1M +
        (outputTokens / 1_000_000) * m.outputPer1M);

    const cacheEligible = staticPrefixTokens >= 1024;
    const hitFraction = cacheEligible ? cacheHitRate / 100 : 0;
    const cachedTokensPerReq = staticPrefixTokens * hitFraction;
    const uncachedInputPerReq = staticPrefixTokens * (1 - hitFraction) + dynamicTokens;

    const optimizedDaily =
      requestsPerDay *
      ((uncachedInputPerReq / 1_000_000) * m.inputPer1M +
        (cachedTokensPerReq / 1_000_000) * m.cachedPer1M +
        (outputTokens / 1_000_000) * m.outputPer1M);

    const savingsPct = uncachedDaily > 0 ? ((uncachedDaily - optimizedDaily) / uncachedDaily) * 100 : 0;
    return {
      uncachedDaily,
      optimizedDaily,
      savingsPct,
      cacheEligible,
      monthlySavings: (uncachedDaily - optimizedDaily) * 30,
    };
  }, [modelKey, staticPrefixTokens, dynamicTokens, outputTokens, requestsPerDay, cacheHitRate]);

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDE7D9] pb-4">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            Token, Prompt-Cache &amp; Model Cost Simulator
          </h3>
          <p className="mt-1 text-sm text-[#5E5A54]">
            Model how ephemeral prompt caching (&ge; 1,024 prefix tokens) and model tier routing affect daily spend.
          </p>
        </div>
        <div className="flex gap-2">
          {(["sonnet", "haiku"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setModelKey(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                modelKey === k
                  ? "bg-[#C2593F] text-white"
                  : "border border-[#D8D0BE] bg-[#FAF8F4] text-[#4B4742]"
              }`}
            >
              {MODELS[k].name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block text-sm">
            <span className="flex justify-between font-medium text-[#1A1918]">
              <span>Static Prefix Tokens (System + Tools + Docs)</span>
              <span className="font-mono-code text-[#C2593F]">{staticPrefixTokens}</span>
            </span>
            <input
              type="range"
              min={256}
              max={16000}
              step={256}
              value={staticPrefixTokens}
              onChange={(e) => setStaticPrefixTokens(Number(e.target.value))}
              className="mt-2 w-full accent-[#C2593F]"
            />
          </label>

          <label className="block text-sm">
            <span className="flex justify-between font-medium text-[#1A1918]">
              <span>Dynamic User Tokens</span>
              <span className="font-mono-code">{dynamicTokens}</span>
            </span>
            <input
              type="range"
              min={100}
              max={4000}
              step={100}
              value={dynamicTokens}
              onChange={(e) => setDynamicTokens(Number(e.target.value))}
              className="mt-2 w-full accent-[#C2593F]"
            />
          </label>

          <label className="block text-sm">
            <span className="flex justify-between font-medium text-[#1A1918]">
              <span>Max Output Tokens</span>
              <span className="font-mono-code">{outputTokens}</span>
            </span>
            <input
              type="range"
              min={100}
              max={4000}
              step={100}
              value={outputTokens}
              onChange={(e) => setOutputTokens(Number(e.target.value))}
              className="mt-2 w-full accent-[#C2593F]"
            />
          </label>

          <label className="block text-sm">
            <span className="flex justify-between font-medium text-[#1A1918]">
              <span>Cache Hit Rate (%)</span>
              <span className="font-mono-code">{cacheHitRate}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={95}
              step={5}
              value={cacheHitRate}
              onChange={(e) => setCacheHitRate(Number(e.target.value))}
              className="mt-2 w-full accent-[#C2593F]"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-[#5E5A54]">
              Daily Requests
              <input
                type="number"
                min={10}
                max={100000}
                value={requestsPerDay}
                onChange={(e) => setRequestsPerDay(Math.max(1, Number(e.target.value)))}
                className="mt-1 h-9 w-full rounded border border-[#D8D0BE] bg-[#FAF8F4] px-2 text-sm text-[#1A1918]"
              />
            </label>
            <label className="block text-xs font-medium text-[#5E5A54]">
              Temperature ({temperature.toFixed(1)})
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="mt-3 w-full accent-[#C2593F]"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#E5DEC9] bg-[#FAF8F4] p-5">
          <div className="space-y-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-[#767067]">
                Baseline Uncached Daily Spend
              </span>
              <p className="font-mono-code text-2xl font-semibold text-[#5E5A54]">
                ${metrics.uncachedDaily.toFixed(2)} / day
              </p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[#767067]">
                Prompt-Cached Daily Spend
              </span>
              <p className="font-mono-code text-3xl font-semibold text-[#C2593F]">
                ${metrics.optimizedDaily.toFixed(2)} / day
              </p>
            </div>
            <div className="rounded-lg border border-[#C5E0CF] bg-[#EAF4EE] p-3 text-xs text-[#265B3F]">
              {metrics.cacheEligible ? (
                <>
                  <strong>{metrics.savingsPct.toFixed(1)}%</strong> daily cost reduction (~$
                  {metrics.monthlySavings.toFixed(2)}/month saved).
                </>
              ) : (
                <>
                  Prefix &lt; 1,024 tokens: prompt caching breakpoint inactive. Combine system rules and static schema docs to reach 1,024+ tokens.
                </>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-[#767067]">
            Temperature guidance:{" "}
            {temperature <= 0.2
              ? "Deterministic (recommended for RAG citations, JSON schemas, classification, and code edits)."
              : temperature <= 0.6
                ? "Balanced (recommended for tutorials and explanations)."
                : "Exploratory (recommended for Creative Studio ideation)."}
          </p>
        </div>
      </div>
    </Card>
  );
}
