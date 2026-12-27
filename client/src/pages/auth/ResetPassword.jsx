import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, LockKeyhole, CircleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { resetPasswordSchema } from "../../features/auth/authValidation.js";
import { ROUTES } from "../../constants/routes.js";
import PasswordInput from "../../components/ui/PasswordInput.jsx";
import Button from "../../components/ui/Button.jsx";
import { useDispatch } from "react-redux";
import { resetPasswordApi } from "../../api/authApi.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { clearCredentials } from "../../features/auth/authSlice.js";
import { resetProjects } from "../../features/projects/projectSlice.js";
import { resetTasks } from "../../features/tasks/taskSlice.js";
import { resetMembers } from "../../features/members/memberSlice.js";
import { resetComments } from "../../features/comments/commentSlice.js";

function ResetPassword() {
  const { hash } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Extract reset token from URL fragment
  const token = /^#token=([a-f0-9]{64})$/.exec(hash)?.[1];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),

    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data) => {
    try {
      const response = await resetPasswordApi({
        token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      // Clear previous authentication state
      dispatch(clearCredentials());

      // Clear previous workspace data
      dispatch(resetProjects());
      dispatch(resetTasks());
      dispatch(resetMembers());
      dispatch(resetComments());

      toast.success(response.message);

      // Redirect to login
      navigate(ROUTES.LOGIN, {
        replace: true,
      });
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to reset password. Please try again.",
        ),
      );
    }
  };
  // Missing or invalid token format
  if (!token) {
    return (
      <div className="w-full text-center">
        <div
          className="
            mx-auto mb-6 flex size-16
            items-center justify-center
            rounded-2xl bg-danger/10 text-danger-text
          "
        >
          <CircleAlert size={32} aria-hidden="true" />
        </div>

        <h1
          className="
            text-2xl font-extrabold
            tracking-tight text-text-primary
          "
        >
          Invalid reset link
        </h1>

        <p
          className="
            mt-3 text-sm leading-relaxed
            text-text-secondary
          "
        >
          This password reset link is missing or invalid. Please request a new
          reset link.
        </p>

        <Link
          to={ROUTES.FORGOT_PASSWORD}
          className="
            mt-6 inline-flex items-center gap-2
            rounded-xl bg-primary px-6 py-3
            text-sm font-semibold text-white
            transition-colors hover:bg-primary-hover
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-focus-ring
          "
        >
          Request New Link
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Reset Password Icon */}
      <div
        className="
          mb-6 flex size-14 items-center
          justify-center rounded-2xl
          bg-primary/10 text-primary-text
        "
      >
        <LockKeyhole size={28} aria-hidden="true" />
      </div>

      {/* Page Heading */}
      <div className="mb-8">
        <h1
          className="
            text-3xl font-extrabold tracking-tight
            text-text-primary
          "
        >
          Set new password
        </h1>

        <p
          className="
            mt-3 text-sm leading-relaxed
            text-text-secondary
          "
        >
          Create a strong, unique password to keep your FlowPilot account
          secure.
        </p>
      </div>

      {/* Reset Password Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <PasswordInput
          label="New Password"
          placeholder="Enter new password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          aria-describedby="password-hint"
          required
          {...register("newPassword")}
        />

        <p id="password-hint" className="text-xs text-text-secondary">
          Use at least 8 characters.
        </p>

        <PasswordInput
          label="Confirm Password"
          placeholder="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
          {...register("confirmPassword")}
        />

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? "Resetting password..." : "Reset Password"}

          {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
        </Button>
      </form>

      {/* Back to Login */}
      <div
        className="
          mt-8 border-t border-border
          pt-6 text-center
        "
      >
        <Link
          to={ROUTES.LOGIN}
          className="
            inline-flex items-center gap-2
            rounded-lg text-sm font-bold
            text-primary-text hover:underline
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

export default ResetPassword;
