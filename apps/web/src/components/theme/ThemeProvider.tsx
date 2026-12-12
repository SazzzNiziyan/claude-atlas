"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "atlas-theme";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => undefined,
  mounted: false,
});

function resolveThemeValue(pref: ThemePreference): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function applyThemeToDocument(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveThemeValue(pref);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.style.colorScheme = resolved;
    root.dataset.themePref = pref;
  }
  return resolved;
}

export function ThemeProvider({
  children,
  isAuthenticated = false,
}: {
  children: ReactNode;
  isAuthenticated?: boolean;
}) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial: ThemePreference = "system";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        initial = saved;
      }
    } catch {
      // Ignore storage access errors
    }
    setThemeState(initial);
    setResolvedTheme(applyThemeToDocument(initial));
    setMounted(true);

    if (isAuthenticated) {
      fetch("/api/preferences")
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { theme?: string | null } | null) => {
          if (
            data?.theme === "light" ||
            data?.theme === "dark" ||
            data?.theme === "system"
          ) {
            try {
              window.localStorage.setItem(STORAGE_KEY, data.theme);
            } catch {
              // ignore
            }
            setThemeState(data.theme);
            setResolvedTheme(applyThemeToDocument(data.theme));
          }
        })
        .catch(() => {
          // Offline / DB unavailable degrades cleanly
        });
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      setResolvedTheme(applyThemeToDocument("system"));
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setThemeState(next);
      setResolvedTheme(applyThemeToDocument(next));
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
      if (isAuthenticated) {
        fetch("/api/preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: next }),
        }).catch(() => {
          // Non-blocking sync
        });
      }
    },
    [isAuthenticated],
  );

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, mounted }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  Icon: typeof Sun;
}> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

export function ThemeSelector({
  variant = "compact",
}: {
  variant?: "compact" | "full";
}) {
  const { theme, setTheme, mounted } = useTheme();

  if (variant === "full") {
    return (
      <div
        role="radiogroup"
        aria-label="Color theme preference"
        className="inline-flex flex-wrap gap-2"
      >
        {THEME_OPTIONS.map(({ value, label, Icon }) => {
          const active = mounted && theme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer ${
                active
                  ? "border-accent bg-accent text-on-accent shadow-xs"
                  : "border-edge bg-surface text-ink hover:border-edge-strong hover:bg-surface-hover"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="inline-flex items-center rounded-lg border border-edge bg-surface p-0.5"
    >
      {THEME_OPTIONS.map(({ value, label, Icon }) => {
        const active = mounted ? theme === value : value === "system";
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            onClick={() => setTheme(value)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.95] motion-reduce:active:scale-100 cursor-pointer ${
              active
                ? "bg-accent text-on-accent shadow-xs"
                : "text-ink-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
