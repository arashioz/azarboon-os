"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Phone, Users } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiListCustomers,
  type CustomerCategory,
} from "@/lib/api-customers";
import { getToken } from "@/lib/auth-storage";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function CustomersPage() {
  return (
    <DashboardGate title="مشتریان">
      <CustomersContent />
    </DashboardGate>
  );
}

function CustomersContent() {
  const [categories, setCategories] = useState<CustomerCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiListCustomers(token);
      setCategories(res.categories);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "بارگذاری ناموفق");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>خطا</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>مشتری ثبت نشده</CardTitle>
          <CardDescription>
            هنوز مشتری در سیستم نیست. فعلاً فقط مشاهدهٔ لیست فعال است.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Users className="size-4" />
        <span>{total} مشتری</span>
        <span>·</span>
        <span>{categories.length} دسته</span>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        دسته‌بندی خودکار: اگر «شرکت» ثبت شده باشد بر اساس شرکت، در غیر این صورت
        بر اساس حرف اول نام.
      </p>

      <div className="space-y-4">
        {categories.map((cat) => (
          <Card key={cat.key}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  {cat.kind === "company" ? (
                    <Building2 className="size-4 text-primary" />
                  ) : (
                    <Users className="size-4 text-primary" />
                  )}
                  {cat.label}
                </CardTitle>
                <Badge variant="secondary">{cat.customers.length}</Badge>
              </div>
              <CardDescription>
                {cat.kind === "company"
                  ? "گروه شرکتی"
                  : "گروه الفبایی (بدون شرکت)"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {cat.customers.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{c.name}</p>
                    {c.city ? (
                      <p className="text-xs text-muted-foreground">{c.city}</p>
                    ) : null}
                    {c.notes ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.notes}
                      </p>
                    ) : null}
                  </div>
                  {c.phone ? (
                    <a
                      href={`tel:${c.phone}`}
                      className="flex shrink-0 items-center gap-1.5 text-sm text-primary"
                    >
                      <Phone className="size-3.5" />
                      {c.phone}
                    </a>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}