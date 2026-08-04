import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/auth/useAuth";
import { Loader } from "@/components/Loader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { Card, CardContent } from "@/components/ui/Card";
import { roleHomePath } from "@/utils";

const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(80),
  lastName: z.string().min(1, "Last name is required").max(80),
  email: z.email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[0-9]/, "Include a number"),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    },
  });

  if (isLoading) return <Loader fullPage label="Loading…" />;
  if (isAuthenticated && user) {
    return <Navigate to={roleHomePath(user.role)} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const nextUser = await registerUser(values);
      toast.success("Account created");
      navigate(roleHomePath(nextUser.role), { replace: true });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? ((error.response?.data as { error?: { message?: string } })?.error
            ?.message ?? "Registration failed")
        : "Registration failed";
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
              Create account
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Register as a farmer to get started.
            </p>
          </div>

          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="First name"
                htmlFor="firstName"
                error={errors.firstName?.message}
              >
                <Input
                  id="firstName"
                  invalid={Boolean(errors.firstName)}
                  {...register("firstName")}
                />
              </FormField>
              <FormField
                label="Last name"
                htmlFor="lastName"
                error={errors.lastName?.message}
              >
                <Input
                  id="lastName"
                  invalid={Boolean(errors.lastName)}
                  {...register("lastName")}
                />
              </FormField>
            </div>
            <FormField label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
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
                invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </FormField>
            <Button type="submit" className="w-full" loading={isSubmitting}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
