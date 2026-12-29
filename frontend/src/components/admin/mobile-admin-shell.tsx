"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Users, Package, Warehouse, Menu, LogOut } from "lucide-react";
import type { AuthUser } from "@/lib/api";
import { clearSession } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const navItems = [
  { href: "/dashboard", label: "خانه", icon: Home },
  { href: "/dashboard/customers", label: "مشتریان", icon: Users },
  { href: "/dashboard/products", label: "محصولات", icon: Package },
  { href: "/dashboard/warehouse", label: "انبار", icon: Warehouse },
] as const;

/** چهار آیتم در یک ردیف روی گوشی شلوغ می‌شود — پایین فقط سه بخش اصلی */
const mobileBottomNav = navItems.filter((i) => i.href !== "/dashboard");

function initials(name: string) {
  return name.trim().charAt(0) || "ا";
}

function navActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type MobileAdminShellProps = {
  user: AuthUser;
  title: string;
  children: React.ReactNode;
};

function SidebarNavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: (typeof navItems)[number];
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = navActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-primary/15 text-primary"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

function BottomNavLink({
  item,
  pathname,
}: {
  item: (typeof mobileBottomNav)[number];
  pathname: string;
}) {
  const active = navActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "flex w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-2 transition-colors",
        active
          ? "bg-primary/15 text-primary"
          : "text-muted-foreground active:bg-muted/60",
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span className="w-full truncate text-center text-[0.65rem] leading-tight">
        {item.label}
      </span>
    </Link>
  );
}

export function MobileAdminShell({
  user,
  title,
  children,
}: MobileAdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background md:min-h-screen md:flex-row">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-s border-border bg-card/40 md:flex lg:w-64">
        <div className="border-b border-border px-5 py-5">
          <BrandLogo size={40} />
          <p className="mt-2 text-xs text-muted-foreground">پنل مدیریت</p>
        </div>
        <nav aria-label="ناوبری اصلی" className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map((item) => (
            <SidebarNavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        <div className="border-t border-border p-4">
          <div className="mb-3 flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{initials(user.displayName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 text-right">
              <p className="truncate text-sm font-medium">{user.displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={logout}
          >
            <LogOut className="size-4" />
            خروج
          </Button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 shrink-0 border-b border-border/80 bg-background/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md md:px-8 md:py-4">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 md:items-baseline md:gap-3">
              <Link
                href="/dashboard"
                className="shrink-0 md:pointer-events-none md:cursor-default"
                aria-label="خانه"
              >
                <BrandLogo size={32} showWordmark={false} className="md:hidden" />
              </Link>
              <h1 className="truncate text-sm font-semibold md:text-xl">
                {title}
              </h1>
            </div>

            <div className="shrink-0 md:hidden">
              <Sheet>
                <SheetTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="باز کردن منو"
                    />
                  }
                >
                  <Menu className="size-4" />
                </SheetTrigger>
                <SheetContent side="left" className="flex w-[min(100%,18rem)] flex-col gap-0 p-0">
                  <SheetHeader className="border-b border-border px-4 pb-4 pt-4 text-right">
                    <div className="flex items-center gap-3">
                      <Avatar size="lg">
                        <AvatarFallback>
                          {initials(user.displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1 text-right">
                        <SheetTitle className="truncate">
                          {user.displayName}
                        </SheetTitle>
                        <SheetDescription className="truncate">
                          {user.email}
                        </SheetDescription>
                      </div>
                    </div>
                  </SheetHeader>
                  <nav
                    aria-label="منوی اصلی"
                    className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
                  >
                    {navItems.map((item) => (
                      <SidebarNavLink
                        key={item.href}
                        item={item}
                        pathname={pathname}
                      />
                    ))}
                  </nav>
                  <div className="border-t border-border p-4">
                    <Button
                      variant="destructive"
                      className="w-full gap-2"
                      onClick={logout}
                    >
                      <LogOut className="size-4" />
                      خروج از حساب
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-x-hidden px-4 py-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mx-auto md:w-full md:max-w-6xl md:px-8 md:py-8 md:pb-8">
          {children}
        </main>

        <nav
          aria-label="ناوبری پایین"
          className="fixed inset-x-0 bottom-0 z-40 shrink-0 border-t border-border bg-background/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-md md:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-3 gap-0 px-1">
            {mobileBottomNav.map((item) => (
              <li key={item.href} className="min-w-0">
                <BottomNavLink item={item} pathname={pathname} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}