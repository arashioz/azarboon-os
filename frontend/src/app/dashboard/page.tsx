"use client";

import Link from "next/link";
import {
  Home,
  LayoutGrid,
  Package,
  PackagePlus,
  QrCode,
  ScanLine,
  Settings2,
  Users,
  Warehouse,
} from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { BrandLogo } from "@/components/brand-logo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const sections = [
  {
    title: "اصلی",
    items: [
      {
        href: "/dashboard/customers",
        label: "مشتریان",
        description: "لیست مشتریان با دسته‌بندی خودکار",
        icon: Users,
      },
      {
        href: "/dashboard/products",
        label: "محصولات",
        description: "کاتالوگ با دسته‌ها و فیلدهای پویا",
        icon: Package,
      },
      {
        href: "/dashboard/warehouse",
        label: "انبار",
        description: "داشبورد موجودی، QR و اسکن",
        icon: Warehouse,
      },
    ],
  },
  {
    title: "میانبر محصولات",
    items: [
      {
        href: "/dashboard/products/new",
        label: "محصول جدید",
        description: "ثبت مدل و تصاویر",
        icon: PackagePlus,
      },
      {
        href: "/dashboard/product-types",
        label: "دسته‌های محصول",
        description: "قفل، درب، فیلدها — ویرایش و حذف",
        icon: Settings2,
      },
      {
        href: "/dashboard/products/fields",
        label: "پیشنهاد فیلدها",
        description: "لیست مدل، سایز، شرکت برای پیشنهاد",
        icon: Settings2,
      },
    ],
  },
  {
    title: "میانبر انبار",
    items: [
      {
        href: "/dashboard/warehouse/create",
        label: "برچسب QR",
        description: "ساخت و اتصال برچسب",
        icon: QrCode,
      },
      {
        href: "/dashboard/warehouse/scan",
        label: "اسکن QR",
        description: "دوربین یا ورود دستی کد",
        icon: ScanLine,
      },
    ],
  },
] as const;

export default function DashboardHomePage() {
  return (
    <DashboardGate title="خانه">
      <div className="space-y-6 md:space-y-8">
        <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
          <CardHeader className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <BrandLogo size={48} showWordmark={false} />
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <LayoutGrid className="size-5 text-primary" />
                azarboon OS
              </CardTitle>
              <CardDescription className="mt-1 text-sm leading-relaxed">
                از این صفحه به بخش‌های اصلی بروید. فعلاً همهٔ مسیرها به‌صورت
                میانبر در دسترس است.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>

        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
              {section.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-auto flex-col items-start gap-2 rounded-xl border-border/80 bg-card px-4 py-4 text-right hover:border-primary/30 hover:bg-primary/5",
                    )}
                  >
                    <span className="flex w-full flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <Icon className="size-5 shrink-0 text-primary" />
                      <span className="font-semibold">{item.label}</span>
                    </span>
                    <span className="w-full text-xs font-normal leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        <p className="flex items-center gap-2 text-center text-xs text-muted-foreground md:justify-start">
          <Home className="size-3.5" />
          صفحهٔ اصلی پنل — نسخهٔ نمایشی مدیریت اذربون
        </p>
      </div>
    </DashboardGate>
  );
}