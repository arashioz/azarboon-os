"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiMe, type AuthUser } from "@/lib/api";
import { clearSession, getStoredUser, getToken } from "@/lib/auth-storage";
import { MobileAdminShell } from "@/components/admin/mobile-admin-shell";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardGate({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    const stored = getStoredUser();
    if (stored) setUser(stored);

    apiMe(token)
      .then((res) => setUser(res.user))
      .catch(() => {
        clearSession();
        router.replace("/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-dvh space-y-4 bg-background p-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <MobileAdminShell user={user} title={title}>
      {children}
    </MobileAdminShell>
  );
}