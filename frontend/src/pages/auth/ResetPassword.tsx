import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { Card, CardContent } from "@/components/ui/Card";
import { authApi } from "@/features/auth/api";

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[0-9]/, "Include a number")
      .regex(/[^A-Za-z0-9]/, "Include a special character"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token")?.trim() ?? "";
  const navigate = useNavigate();
  const [success, setSuccess] = useState(false);
  const [invalidToken, setInvalidToken] = useState(!token);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      navigate("/login", { replace: true });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [success, navigate]);

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await authApi.resetPassword(token, values.newPassword);
      setSuccess(true);
      setInvalidToken(false);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? ((error.response?.data as { error?: { message?: string } })?.error
            ?.message ?? "Unable to reset password.")
        : "Unable to reset password.";
      if (/expired|invalid reset token|invalid/i.test(message)) {
        setInvalidToken(true);
      } else {
        setErrorMessage(message);
      }
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-lime-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              AgroVision AI
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              Reset password
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Choose a strong new password for your account.
            </p>
          </div>

          {invalidToken && !success ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                This password reset link has expired.
              </div>
              <p className="text-center text-sm text-slate-500">
                <Link
                  to="/login"
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Back to Login
                </Link>
              </p>
            </div>
          ) : success ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                Password changed successfully. Redirecting to login…
              </div>
              <p className="text-center text-sm text-slate-500">
                <Link
                  to="/login"
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Go to Login now
                </Link>
              </p>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={onSubmit} noValidate>
              {errorMessage ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  {errorMessage}
                </div>
              ) : null}
              <FormField
                label="New password"
                htmlFor="newPassword"
                error={errors.newPassword?.message}
                hint="8+ chars with upper, lower, number, and special character"
              >
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  invalid={Boolean(errors.newPassword)}
                  {...register("newPassword")}
                />
              </FormField>
              <FormField
                label="Confirm password"
                htmlFor="confirmPassword"
                error={errors.confirmPassword?.message}
              >
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  invalid={Boolean(errors.confirmPassword)}
                  {...register("confirmPassword")}
                />
              </FormField>
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Reset Password
              </Button>
              <p className="text-center text-sm text-slate-500">
                <Link
                  to="/login"
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Back to Login
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
