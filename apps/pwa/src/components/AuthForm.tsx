"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { API_ROUTES } from "@hari-home-ai/api-contracts";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest } from "@/lib/api-client";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = isRegister ? API_ROUTES.auth.register : API_ROUTES.auth.login;
      const payload = isRegister
        ? {
            email,
            password,
            displayName,
            householdName: householdName.trim() || undefined,
            preferredLocale: "en-IN",
          }
        : {
            email,
            password,
            platform: "PWA_DESKTOP",
          };

      await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to authenticate.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 py-12">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-white/10 bg-surface p-8">
        <header className="space-y-3">
          <BrandLogo size="lg" showSubtitle />
          <div className="space-y-1 pt-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F5F7FA]">
              {isRegister ? "Create household account" : "Sign in to Hari Home AI"}
            </h1>
            <p className="text-sm text-[#A7B0C0]">
              Secured with HttpOnly session cookies — no tokens stored in localStorage.
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#A7B0C0]">Display name</span>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA] focus:border-accent focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#A7B0C0]">Household name (optional)</span>
                <input
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA] focus:border-accent focus:outline-none"
                />
              </label>
            </>
          )}

          <label className="block space-y-1.5 text-sm">
            <span className="text-[#A7B0C0]">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA] focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="text-[#A7B0C0]">Password</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={isRegister ? 12 : 1}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 pr-11 text-[#F5F7FA] focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#A7B0C0] hover:bg-white/10 hover:text-[#F5F7FA]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-status-danger/40 bg-status-danger/10 px-3 py-2 text-sm text-[#FFD2CE]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting
              ? isRegister
                ? "Creating account..."
                : "Signing in..."
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <footer className="text-center text-sm text-[#A7B0C0]">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-accent hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New household?{" "}
              <Link href="/register" className="text-accent hover:underline">
                Create an account
              </Link>
            </>
          )}
        </footer>
      </div>
    </main>
  );
}
