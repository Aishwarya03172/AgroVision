import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/auth/useAuth";
import { Loader } from "@/components/Loader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { Card, CardContent } from "@/components/ui/Card";
import { roleHomePath } from "@/utils";

const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (isLoading) return <Loader fullPage label="Loading…" />;
  if (isAuthenticated && user) {
    return <Navigate to={from ?? roleHomePath(user.role)} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const nextUser = await login(values);
      toast.success("Welcome back");
      navigate(from ?? roleHomePath(nextUser.role), { replace: true });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? ((error.response?.data as { error?: { message?: string } })?.error
            ?.message ?? "Login failed")
        : "Login failed";
      toast.error(message);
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
              Sign in
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Access your farm intelligence dashboard.
            </p>
          </div>

          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <FormField label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </FormField>
            <FormField
              label="Password"
              htmlFor="password"
              error={errors.password?.message}
            >
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </FormField>
            <div className="-mt-1 flex justify-end">
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Forgot Password?
              </Link>
            </div>
            <Button type="submit" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{" "}
            <Link
              to="/register"
              className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
