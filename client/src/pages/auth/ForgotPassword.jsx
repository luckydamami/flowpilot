import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, ArrowLeft, Send, KeyRound } from "lucide-react";
import toast from "react-hot-toast";

import { forgotPasswordSchema } from "../../features/auth/authValidation.js";

import { ROUTES } from "../../constants/routes.js";

import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import { useState } from "react";

import { forgotPasswordApi } from "../../api/authApi.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

function ForgotPassword() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),

    defaultValues: {
      email: "",
    },
  });

  // API integration in Step 16.11
  const onSubmit = async (data) => {
    try {
      const response = await forgotPasswordApi({
        email: data.email,
      });

      setEmailSent(true);

      toast.success(response.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };
  const [emailSent, setEmailSent] = useState(false);

  if (emailSent) {
    return (
      <div className="w-full text-center">
        <div
          className="
          mx-auto mb-6 flex size-16
          items-center justify-center
          rounded-2xl bg-primary/10 text-primary-text
        "
        >
          <Mail size={32} aria-hidden="true" />
        </div>

        <h1
          className="
          text-3xl font-extrabold
          tracking-tight text-text-primary
        "
        >
          Check your email
        </h1>

        <p
          role="status"
          className="
          mt-4 text-sm leading-relaxed
          text-text-secondary
        "
        >
          If an account exists with this email address, you will receive a
          password reset link.
        </p>

        <p className="mt-3 text-xs text-text-secondary">
          The reset link expires in 15 minutes.
        </p>

        <div className="mt-6">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setEmailSent(false)}
          >
            Try another email
          </Button>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <Link
            to={ROUTES.LOGIN}
            className="
            inline-flex items-center gap-2
            text-sm font-bold text-primary-text
            hover:underline
          "
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Back to Login
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="w-full">
      {/* Password Recovery Icon */}
      <div
        className="
          mb-6 flex size-14 items-center justify-center
          rounded-2xl bg-primary/10 text-primary-text
        "
      >
        <KeyRound size={28} aria-hidden="true" />
      </div>

      {/* Page Heading */}
      <div className="mb-8">
        <h1
          className="
            text-3xl font-extrabold tracking-tight
            text-text-primary
          "
        >
          Forgot password?
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-text-secondary">
          No worries! Enter your registered email address and we'll send you a
          link to reset your password.
        </p>
      </div>

      {/* Forgot Password Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          startAdornment={<Mail size={18} aria-hidden="true" />}
          error={errors.email?.message}
          required
          {...register("email")}
        />

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? "Sending..." : "Send Reset Link"}

          {!isSubmitting && <Send size={17} aria-hidden="true" />}
        </Button>
      </form>

      {/* Security Information */}
      <p
        className="
          mt-5 text-center text-xs
          leading-relaxed text-text-secondary
        "
      >
        For your security, the reset link will expire in 15 minutes.
      </p>

      {/* Back to Login */}
      <div className="mt-8 border-t border-border pt-6 text-center">
        <Link
          to={ROUTES.LOGIN}
          className="
            inline-flex items-center gap-2 rounded-lg
            text-sm font-bold text-primary-text
            hover:underline
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-focus-ring
          "
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
