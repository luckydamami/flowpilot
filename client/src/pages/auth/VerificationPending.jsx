import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { MailCheck, Mail, ArrowLeft, RefreshCw, Clock3 } from "lucide-react";

import toast from "react-hot-toast";

import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";

import { ROUTES } from "../../constants/routes.js";
import { resendVerificationApi } from "../../api/authApi.js";
import { resendVerificationSchema } from "../../features/auth/authValidation.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

const RESEND_COOLDOWN = 60;

function VerificationPending() {
  const { state } = useLocation();

  const email = state?.email ?? "";
  const emailSent = state?.verificationEmailSent;

  const [countdown, setCountdown] = useState(
    email && typeof emailSent === "boolean" ? RESEND_COOLDOWN : 0,
  );

  const [requestAccepted, setRequestAccepted] = useState(false);

  const isSubmittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: {
      email,
    },
  });

  // Resend cooldown timer
  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  // Resend verification email
  const handleResend = async (data) => {
    if (countdown > 0 || isSubmittingRef.current) return;

    isSubmittingRef.current = true;

    try {
      const response = await resendVerificationApi(data.email);

      if (!response?.success) {
        throw new Error("Unable to process verification request.");
      }

      setRequestAccepted(true);
      setCountdown(RESEND_COOLDOWN);
    } catch (error) {
      if (error.response?.status === 429) {
        const retryAfter = Number(error.response.headers?.["retry-after"]);

        setCountdown(
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.ceil(retryAfter)
            : RESEND_COOLDOWN,
        );
      }

      toast.error(
        getApiErrorMessage(error, "Unable to request a verification email."),
      );
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Email Icon */}
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary-text">
        <MailCheck size={32} aria-hidden="true" />
      </div>

      {/* Page Heading */}
      <div className="space-y-2">
        <h2 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
          {email ? "Verify your email" : "Request verification email"}
        </h2>

        <p className="text-sm leading-relaxed text-text-secondary">
          {email
            ? "Verify your email address to activate your FlowPilot account."
            : "Enter your registered email to request a verification link or password setup instructions."}
        </p>
      </div>

      {/* Registration Email Information */}
      {email && emailSent === true && !requestAccepted && (
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm text-text-secondary">
            We sent a verification link to
          </p>

          <p className="mt-1 break-all text-sm font-semibold text-text-primary">
            {email}
          </p>
        </div>
      )}

      {/* Initial Delivery Failure */}
      {emailSent === false && !requestAccepted && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
        >
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Your account was created, but we couldn't send the verification
            email. Please request a new link.
          </p>
        </div>
      )}

      {/* Resend Request Accepted */}
      {requestAccepted && (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-info-text/20 bg-info-bg p-4 text-sm text-info-text"
        >
          <p>
            Request received. If setup is incomplete, check your inbox and spam
            folder for a verification link or password setup instructions.
          </p>
          <p>
            Already verified?{" "}
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              className="rounded font-semibold underline focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              Set or reset your password
            </Link>
            {" "}or sign in if your account is ready.
          </p>
        </div>
      )}

      {/* Resend Verification Form */}
      <form
        onSubmit={(event) => handleSubmit(handleResend)(event)}
        className="space-y-5"
        noValidate
      >
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          startAdornment={<Mail size={18} />}
          error={errors.email?.message}
          readOnly={isSubmitting}
          {...register("email", {
            onChange: () => setRequestAccepted(false),
          })}
        />

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={isSubmitting}
          disabled={countdown > 0 || isSubmitting}
        >
          {isSubmitting ? (
            "Sending..."
          ) : countdown > 0 ? (
            <>
              <Clock3 size={18} aria-hidden="true" />
              Resend in {countdown}s
            </>
          ) : (
            <>
              <RefreshCw size={18} aria-hidden="true" />
              Resend Verification Email
            </>
          )}
        </Button>
      </form>

      {/* Additional Information */}
      <div className="rounded-xl border border-border bg-background p-4">
        <h3 className="text-sm font-semibold text-text-primary">
          Didn't receive the email?
        </h3>

        <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm leading-relaxed text-text-secondary">
          <li>Check your spam or junk folder.</li>
          <li>Make sure your email address is correct.</li>
          <li>Allow a few minutes for delivery.</li>
          <li>Use the latest verification link.</li>
        </ul>
      </div>

      {/* Back to Login */}
      <div className="border-t border-border pt-6 text-center">
        <Link
          to={ROUTES.LOGIN}
          replace
          className="
            inline-flex items-center gap-2
            rounded-md text-sm font-semibold
            text-primary-text hover:underline
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-focus-ring
          "
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default VerificationPending;
