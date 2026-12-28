import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import {
  MailCheck,
  ShieldAlert,
  CircleCheck,
  Clock3,
  CircleAlert,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import Button from "../../components/ui/Button.jsx";
import { ROUTES } from "../../constants/routes.js";
import { verifyEmailApi } from "../../api/authApi.js";

// Verification UI States
const verificationStates = {
  ready: {
    icon: MailCheck,
    title: "Verify your email",
    description:
      "Confirm your email address to activate your FlowPilot account.",
    style: "bg-primary/10 text-primary-text",
  },

  loading: {
    icon: LoaderCircle,
    title: "Verifying your email",
    description: "Please wait while we verify your email address.",
    style: "bg-primary/10 text-primary-text",
  },

  success: {
    icon: CircleCheck,
    title: "You're ready to sign in!",
    description:
      "Your email has been successfully verified. You can now sign in to FlowPilot using your registered email address and password.",
    style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  expired: {
    icon: Clock3,
    title: "Verification link expired",
    description:
      "This verification link has expired. Please request a new verification email.",
    style: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },

  invalid: {
    icon: ShieldAlert,
    title: "Invalid or expired link",
    description:
      "This verification link is invalid, expired or has already been used. Please request a new verification email.",
    style: "bg-danger/10 text-danger-text",
  },

  error: {
    icon: CircleAlert,
    title: "Something went wrong",
    description:
      "We couldn't verify your email. Please check your connection and try again.",
    style: "bg-danger/10 text-danger-text",
  },

  networkError: {
    icon: CircleAlert,
    title: "Connection problem",
    description:
      "Unable to connect to the server. Please check your internet connection and try again.",
    style: "bg-danger/10 text-danger-text",
  },

  timeout: {
    icon: Clock3,
    title: "Request timed out",
    description: "The verification request took too long. Please try again.",
    style: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },

  serverError: {
    icon: CircleAlert,
    title: "Service temporarily unavailable",
    description:
      "We're experiencing a temporary issue. Please try again later.",
    style: "bg-danger/10 text-danger-text",
  },

  rateLimited: {
    icon: Clock3,
    title: "Too many attempts",
    description:
      "You've made too many verification requests. Please wait a few minutes before trying again.",
    style: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },

  setup: {
    icon: KeyRound,
    title: "Set your password",
    description:
      "Your email has been verified. For your account security, you need to set a password before signing in.",
    style: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
};

// Extract verification token from URL fragment
function VerifyEmail() {
  const { hash } = useLocation();

  const token = /^#token=([a-f0-9]{64})$/.exec(hash)?.[1];

  return <VerificationContent key={hash} token={token} />;
}

// Email verification functionality
function VerificationContent({ token }) {
  const [status, setStatus] = useState(token ? "ready" : "invalid");

  const isSubmitting = useRef(false);

  // Handle email verification
  const handleVerifyEmail = async () => {
    if (!token || isSubmitting.current) return;

    isSubmitting.current = true;

    setStatus("loading");

    try {
      const response = await verifyEmailApi(token);

      const passwordSetupRequired = response?.data?.passwordSetupRequired;

      // Validate API response
      if (
        response?.success !== true ||
        typeof passwordSetupRequired !== "boolean"
      ) {
        setStatus("error");
        return;
      }

      // Handle successful verification
      setStatus(passwordSetupRequired ? "setup" : "success");
    } catch (error) {
      if (!axios.isAxiosError(error)) {
        setStatus("error");
        return;
      }

      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        setStatus("timeout");
        return;
      }

      if (!error.response) {
        setStatus("networkError");
        return;
      }

      const statusCode = error.response.status;

      switch (statusCode) {
        case 400:
        case 422:
          setStatus("invalid");
          break;

        case 410:
          setStatus("expired");
          break;

        case 429:
          setStatus("rateLimited");
          break;

        default:
          setStatus(statusCode >= 500 ? "serverError" : "error");
      }
    } finally {
      isSubmitting.current = false;
    }
  };

  const currentState = verificationStates[status];

  const Icon = currentState.icon;

  const primaryLinkStyles = `
    flex h-12 w-full items-center justify-center gap-2
    rounded-xl bg-primary font-semibold text-white
    shadow-sm hover:bg-primary-hover
    motion-safe:transition-all motion-safe:duration-200
    motion-safe:active:scale-[0.98]
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-focus-ring
  `;

  return (
    <div className="w-full space-y-6">
      {/* Status Icon */}
      <div
        className={`
          flex size-16 items-center justify-center rounded-2xl
          motion-safe:transition-colors motion-safe:duration-300
          ${currentState.style}
        `}
      >
        <Icon
          size={32}
          aria-hidden="true"
          className={status === "loading" ? "motion-safe:animate-spin" : ""}
        />
      </div>

      {/* Status Message */}
      <div
        className="space-y-2"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <h2 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
          {currentState.title}
        </h2>

        <p className="text-sm leading-relaxed text-text-secondary">
          {currentState.description}
        </p>
      </div>

      {/* Verify Email */}
      {status === "ready" && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={handleVerifyEmail}
        >
          <MailCheck size={20} aria-hidden="true" />
          Verify Email
        </Button>
      )}

      {/* Loading */}
      {status === "loading" && (
        <Button type="button" size="lg" className="w-full" loading>
          Verifying...
        </Button>
      )}

      {/* Verification Successful */}
      {status === "success" && (
        <Link to={ROUTES.LOGIN} replace className={primaryLinkStyles}>
          Continue to Sign In
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      )}

      {/* Password Setup Required */}
      {status === "setup" && (
        <div className="space-y-5">
          <div
            className="
        rounded-xl border border-emerald-500/30
        bg-emerald-500/10 p-4
      "
          >
            <div className="flex items-center gap-2">
              <CircleCheck
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-600 dark:text-emerald-400"
              />

              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Email verified successfully
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <h3 className="text-sm font-semibold text-text-primary">
              Complete your account setup
            </h3>

            <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-relaxed text-text-secondary">
              <li>Click the Set Password button below.</li>
              <li>Enter your registered email address.</li>
              <li>Request a password reset link.</li>
              <li>Open the email and create a new password.</li>
              <li>Sign in to your FlowPilot account.</li>
            </ol>
          </div>

          <Link
            to={ROUTES.FORGOT_PASSWORD}
            replace
            className={primaryLinkStyles}
          >
            <KeyRound size={18} aria-hidden="true" />
            Set Password
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Invalid or Expired Verification Link */}
      {(status === "invalid" || status === "expired") && (
        <Link
          to={ROUTES.VERIFICATION_PENDING}
          replace
          className={primaryLinkStyles}
        >
          Request New Link
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      )}

      {/* Retry Verification */}
      {[
        "error",
        "networkError",
        "timeout",
        "serverError",
        "rateLimited",
      ].includes(status) && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={handleVerifyEmail}
        >
          <RefreshCw size={18} aria-hidden="true" />
          Try Again
        </Button>
      )}

      {/* Back to Login */}
      {!["success", "loading", "setup"].includes(status) && (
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
      )}
    </div>
  );
}

export default VerifyEmail;
