import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { Card, CardContent } from "@/components/ui/Card";
import { authApi } from "@/features/auth/api";

const schema = z.object({
  email: z.email("Enter a valid email"),
});

type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { data } = await authApi.forgotPassword(values.email);
      setSuccessMessage(
        data.message ??
          "Check your email for a password reset link."
      );
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? ((error.response?.data as { error?: { message?: string } })?.error
            ?.message ?? "Unable to send reset link. Please try again.")
        : "Unable to send reset link. Please try again.";
      setErrorMessage(message);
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
              Forgot password
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your account email and we&apos;ll send a reset link.
            </p>
          </div>

          {successMessage ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                {successMessage.includes("Check your email")
                  ? successMessage
                  : "Check your email for a password reset link."}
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
          ) : (
            <form className="space-y-4" onSubmit={onSubmit} noValidate>
              {errorMessage ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  {errorMessage}
                </div>
              ) : null}
              <FormField
                label="Email"
                htmlFor="email"
                error={errors.email?.message}
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
              </FormField>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Sending..." : "Send Reset Link"}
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
