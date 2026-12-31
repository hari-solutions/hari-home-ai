"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type DeviceDTO, type NotificationDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function DevicesPage() {
  const router = useRouter();
  const [devices, setDevices] = useState<DeviceDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);

  async function refresh() {
    try {
      const [dev, notif] = await Promise.all([
        apiRequest<DeviceDTO[]>(API_ROUTES.devices.root),
        apiRequest<NotificationDTO[]>(API_ROUTES.notifications.root),
      ]);
      setDevices(dev);
      setNotifications(notif);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
      }
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRevoke(deviceId: string) {
    await apiRequest(API_ROUTES.devices.revoke(deviceId), { method: "POST" });
    await refresh();
  }

  return (
    <AppShell
      title="Devices & Notifications"
      subtitle="Manage active sessions and revoke lost or untrusted devices."
    >
      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Devices
        </h2>
        <ul className="space-y-2">
          {devices.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-[#F5F7FA]">{d.name}</p>
                <p className="text-xs text-[#6E7787]">{d.platform}</p>
              </div>
              {d.revokedAt ? (
                <span className="text-xs text-[#6E7787]">Revoked</span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleRevoke(d.id)}
                  className="text-xs text-status-danger hover:underline"
                >
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No notifications.</p>
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => (
              <li
                key={n.id}
                className="rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <p className="font-medium text-[#F5F7FA]">{n.title}</p>
                <p className="text-xs text-[#A7B0C0]">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
