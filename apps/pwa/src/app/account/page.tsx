"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type AuthUserDTO } from "@hari-home-ai/api-contracts";
import type { SupportedLocale } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function AccountPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [preferredLocale, setPreferredLocale] = useState<SupportedLocale>("en-IN");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<AuthUserDTO>(API_ROUTES.users.profile)
      .then((u) => {
        setDisplayName(u.displayName);
        setPreferredLocale(u.preferredLocale);
      })
      .catch((err) => {
        if (err instanceof ApiRequestError && err.status === 401) {
          router.replace("/login");
        }
      });
  }, [router]);

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      await apiRequest(API_ROUTES.users.profile, {
        method: "PATCH",
        body: JSON.stringify({ displayName: displayName.trim(), preferredLocale }),
      });
      setNotice("Profile updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    }
  }

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      await apiRequest(API_ROUTES.users.password, {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated with Argon2id.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password.");
    }
  }

  return (
    <AppShell title="Account Settings" subtitle="Update your profile details and password.">
      {notice && (
        <p className="rounded-lg border border-status-success/40 bg-status-success/10 p-3 text-sm text-status-success">
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-2xl border border-white/10 bg-surface p-6"
      >
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">Profile</h2>
        <label className="block space-y-1.5 text-sm">
          <span className="text-[#A7B0C0]">Display name</span>
          <input
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA]"
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-[#A7B0C0]">Default language</span>
          <select
            value={preferredLocale}
            onChange={(e) => setPreferredLocale(e.target.value as SupportedLocale)}
            className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA]"
          >
            <option value="en-IN">English (India)</option>
            <option value="gu-IN">ગુજરાતી (Gujarati)</option>
            <option value="hi-IN">हिन्दी (Hindi)</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Save Profile
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-2xl border border-white/10 bg-surface p-6"
      >
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Change Password
        </h2>
        <input
          type="password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Current password"
          className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-[#F5F7FA]"
        />
        <input
          type="password"
          required
          minLength={12}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="New password (min 12 characters)"
          className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-[#F5F7FA]"
        />
        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Update Password
        </button>
      </form>
    </AppShell>
  );
}
