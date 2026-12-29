"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { apiLogin } from "@/lib/api";
import { saveSession } from "@/lib/auth-storage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@azarboon.local");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiLogin(email, password);
      saveSession(data.accessToken, data.user);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطایی رخ داد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-background px-4 py-8 md:min-h-screen">
      <div className="mx-auto w-full max-w-sm md:max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo size={56} className="flex-col gap-2" />
          <p className="mt-3 text-sm text-muted-foreground">
            ورود به پنل مدیریت مجموعه اذربون
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>ورود مدیر</CardTitle>
            <CardDescription>
              ایمیل سازمانی و رمز عبور خود را وارد کنید.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form id="login-form" onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">ایمیل</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">رمز عبور</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error ? (
                <Alert variant="destructive">
                  <AlertTitle>خطا در ورود</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
            </form>
          </CardContent>
          <CardFooter className="flex-col gap-3 border-t-0 bg-transparent">
            <Button
              type="submit"
              form="login-form"
              disabled={loading}
              className="h-11 w-full"
              size="lg"
            >
              {loading ? "در حال ورود…" : "ورود به پنل"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              توسعه: admin@azarboon.local — رمز در backend/.env
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}