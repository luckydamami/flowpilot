import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch, useSelector } from "react-redux";
import { Mail, ArrowRight, MailWarning } from "lucide-react";
import toast from "react-hot-toast";

import { loginUser } from "../../features/auth/authThunks.js";
import { loginSchema } from "../../features/auth/authValidation.js";
import { ROUTES } from "../../constants/routes.js";

import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import PasswordInput from "../../components/ui/PasswordInput.jsx";

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [pendingEmail, setPendingEmail] = useState("");

  const loading = useSelector((state) => state.auth.loading);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data) => {
    setPendingEmail("");

    try {
      await dispatch(
        loginUser({
          email: data.email,
          password: data.password,
        }),
      ).unwrap();

      toast.success("Login successful");

      navigate(ROUTES.DASHBOARD, {
        replace: true,
      });
    } catch (error) {
      if (error === "Please verify your email before logging in.") {
        setPendingEmail(data.email);
        return;
      }

      if (error === "Invalid email or password") {
        toast.error(
          "Invalid email or password. If you recently verified your email and need to set a password, use Forgot Password.",
          {
            duration: 6000,
          },
        );

        return;
      }

      toast.error(
        typeof error === "string" ? error : "Login failed. Please try again.",
      );
    }
  };

  return (
    <div className="w-full">
      {/* Page Heading */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary">
          Welcome back
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          Sign in to your FlowPilot workspace and continue managing your
          projects.
        </p>
      </div>

      {pendingEmail && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
        >
          <div className="flex items-start gap-3">
            <MailWarning
              size={22}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
            />

            <div className="min-w-0 space-y-2">
              <h2 className="text-sm font-bold text-text-primary">
                Email verification required
              </h2>

              <p className="text-sm leading-relaxed text-text-secondary">
                Please verify your email address before signing in. Check your
                inbox for the verification link.
              </p>

              <p className="break-all text-sm font-semibold text-text-primary">
                {pendingEmail}
              </p>

              <Link
                to={ROUTES.VERIFICATION_PENDING}
                state={{ email: pendingEmail }}
                className="inline-flex items-center gap-1 rounded-md text-sm font-bold text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Verification options
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          startAdornment={<Mail size={18} />}
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordInput
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />

        {/* Forgot Password Link */}
        <div className="flex justify-end">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="
      rounded-md text-sm font-semibold
      text-primary-text hover:underline
      focus-visible:outline-2
      focus-visible:outline-offset-4
      focus-visible:outline-focus-ring
    "
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          loading={loading}
          disabled={loading}
          className="mt-2 w-full"
        >
          {loading ? "Signing in..." : "Sign In"}

          {!loading && <ArrowRight size={18} />}
        </Button>
      </form>

      {/* Register Link */}
      <div className="mt-8 border-t border-border pt-6 text-center">
        <p className="text-sm text-text-secondary">
          New to FlowPilot?{" "}
          <Link
            to={ROUTES.REGISTER}
            className="font-bold text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
