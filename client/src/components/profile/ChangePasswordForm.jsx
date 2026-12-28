import { useState } from "react";

import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  KeyRound,
  CircleCheck,
  Circle,
  Info,
  X,
} from "lucide-react";

import Card from "../ui/Card.jsx";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import useEditFocus from "./useEditFocus.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

import { changePasswordSchema } from "../../features/profile/profileValidation.js";

const defaultValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const defaultVisibility = {
  currentPassword: false,
  newPassword: false,
  confirmPassword: false,
};

function ChangePasswordForm({ onChangePassword }) {
  const [isEditing, setIsEditing] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [visibility, setVisibility] = useState(defaultVisibility);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    setFocus,
    formState: { errors, isValid, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    mode: "onChange",
    defaultValues,
  });

  const editButton = useEditFocus(isEditing, setFocus, "currentPassword");

  // Watch password fields
  const currentPassword = useWatch({
    control,
    name: "currentPassword",
  });

  const newPassword = useWatch({
    control,
    name: "newPassword",
  });

  const confirmPassword = useWatch({
    control,
    name: "confirmPassword",
  });

  // Live password validation
  const passwordRules = [
    {
      label: "At least 8 characters",
      valid: newPassword.length >= 8,
    },
    {
      label: "Maximum 72 bytes",
      valid:
        newPassword.length > 0 &&
        new TextEncoder().encode(newPassword).length <= 72,
    },
    {
      label: "Different from current password",
      valid:
        Boolean(currentPassword) &&
        Boolean(newPassword) &&
        currentPassword !== newPassword,
    },
    {
      label: "Both passwords match",
      valid: Boolean(newPassword) && newPassword === confirmPassword,
    },
  ];

  // Toggle individual password visibility
  const toggleVisibility = (field) => {
    setVisibility((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  // Reset password form
  const handleCancel = () => {
    setSubmitError("");
    reset(defaultValues);

    setVisibility(defaultVisibility);

    setIsEditing(false);
  };

  // Submit password change
  const onSubmit = async (data) => {
    if (!onChangePassword || isSubmitting) return;
    setSubmitError("");

    try {
      await onChangePassword(data);

      handleCancel();
    } catch (error) {
      const message = getApiErrorMessage(error, "Unable to change password. Please try again.");
      if (error.response?.status === 400 && /current password is incorrect/i.test(message)) {
        setError("currentPassword", { message }, { shouldFocus: true });
      } else {
        setSubmitError(message);
      }
    }
  };

  // Reusable password visibility button
  const visibilityButton = (field, label) => {
    const visible = visibility[field];

    return (
      <button
        type="button"
        aria-label={`${visible ? "Hide" : "Show"} ${label}`}
        aria-controls={field}
        disabled={isSubmitting}
        onClick={() => toggleVisibility(field)}
        className="
          -mr-2 rounded-lg p-2.5
          text-neutral-text
          hover:bg-primary/10
          hover:text-primary-text
          motion-safe:transition-colors
          focus-visible:outline-2
          focus-visible:outline-focus-ring
        "
      >
        {visible ? (
          <EyeOff size={18} aria-hidden="true" />
        ) : (
          <Eye size={18} aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <Card className="w-full">
      {/* Section Header */}
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-4
          border-b border-border pb-5
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="
              flex size-11 shrink-0
              items-center justify-center
              rounded-xl bg-secondary/10
              text-secondary-text
            "
          >
            <ShieldCheck size={23} aria-hidden="true" />
          </div>

          <div>
            <h2
              className="
                text-lg font-bold
                tracking-tight text-text-primary
              "
            >
              Account Security
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              Manage your password and account security.
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            ref={editButton}
            type="button"
            variant="outline"
            onClick={() => setIsEditing(true)}
            className="
              w-full hover:border-primary-text
              hover:text-primary-text sm:w-auto
            "
          >
            <KeyRound size={17} aria-hidden="true" />
            Change Password
          </Button>
        )}
      </div>

      {/* Default Password Information */}
      {!isEditing && (
        <div
          className="
            mt-5 flex items-center gap-4
            rounded-xl border border-border
            bg-background p-4
          "
        >
          <div
            className="
              flex size-11 shrink-0
              items-center justify-center
              rounded-xl bg-primary/10
              text-primary-text
            "
          >
            <LockKeyhole size={20} aria-hidden="true" />
          </div>

          <div>
            <p className="text-sm font-semibold text-text-primary">Password</p>

            <p
              aria-hidden="true"
              className="
                mt-1 text-base tracking-[0.2em]
                text-neutral-text
              "
            >
              ••••••••••••
            </p>
          </div>
        </div>
      )}

      {/* Change Password Form */}
      {isEditing && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 space-y-6"
          noValidate
        >
          {/* Security Notice */}
          <div
            className="
              flex items-start gap-3
              rounded-xl border border-primary/20
              bg-primary/5 p-4
            "
          >
            <Info
              size={19}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-primary-text"
            />

            <div>
              <p className="text-sm font-semibold text-text-primary">
                Security information
              </p>

              <p className="mt-1 text-sm leading-relaxed text-neutral-text">
                Changing your password will sign you out of all devices.
              </p>
            </div>
          </div>

          {/* Current Password */}
          <div className="max-w-xl">
            <Input
              label="Current Password"
              id="currentPassword"
              required
              type={visibility.currentPassword ? "text" : "password"}
              placeholder="Current password"
              autoComplete="current-password"
              readOnly={isSubmitting}
              startAdornment={<LockKeyhole size={18} aria-hidden="true" />}
              endAdornment={visibilityButton(
                "currentPassword",
                "current password",
              )}
              error={errors.currentPassword?.message}
              {...register("currentPassword", {
                deps: ["newPassword"],
              })}
            />
          </div>

          {/* New Password Fields */}
          <div
            className="
              grid grid-cols-1
              gap-5 md:grid-cols-2
            "
          >
            <Input
              label="New Password"
              id="newPassword"
              required
              aria-describedby="password-requirements"
              type={visibility.newPassword ? "text" : "password"}
              placeholder="Enter a new password"
              autoComplete="new-password"
              readOnly={isSubmitting}
              startAdornment={<LockKeyhole size={18} aria-hidden="true" />}
              endAdornment={visibilityButton("newPassword", "new password")}
              error={errors.newPassword?.message}
              {...register("newPassword", {
                deps: ["confirmPassword"],
              })}
            />

            <Input
              label="Confirm New Password"
              id="confirmPassword"
              required
              type={visibility.confirmPassword ? "text" : "password"}
              placeholder="Repeat password"
              autoComplete="new-password"
              readOnly={isSubmitting}
              startAdornment={<LockKeyhole size={18} aria-hidden="true" />}
              endAdornment={visibilityButton(
                "confirmPassword",
                "confirmed password",
              )}
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
          </div>

          {/* Password Requirements */}
          <div
            className="
              rounded-xl border border-border
              bg-background p-4
            "
          >
            <h3 className="text-sm font-semibold text-text-primary">
              Password requirements
            </h3>

            <ul
              id="password-requirements"
              aria-live="polite"
              className="
                mt-4 grid grid-cols-1
                gap-3 sm:grid-cols-2
              "
            >
              {passwordRules.map((rule) => (
                <li
                  key={rule.label}
                  className={`
                    flex items-center gap-2
                    text-sm
                    motion-safe:transition-colors
                    ${
                      rule.valid
                        ? "text-success-text"
                        : "text-neutral-text"
                    }
                  `}
                >
                  {rule.valid ? (
                    <CircleCheck
                      size={17}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                  ) : (
                    <Circle size={17} aria-hidden="true" className="shrink-0" />
                  )}

                  <span>
                    <span className="sr-only">
                      {rule.valid ? "Met: " : "Not met: "}
                    </span>

                    {rule.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* API Error */}
          {submitError && (
            <div
              role="alert"
              className="
                rounded-xl bg-danger-bg
                p-4 text-sm text-danger-text
              "
            >
              {submitError}
            </div>
          )}

          {/* Form Actions */}
          <div
            className="
              flex flex-col
              gap-3 border-t border-border pt-5
              sm:flex-row sm:justify-end
            "
          >
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              <X size={17} aria-hidden="true" />
              Cancel
            </Button>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!isValid || isSubmitting || !onChangePassword}
              className="w-full sm:w-auto"
            >
              {!isSubmitting && <ShieldCheck size={18} aria-hidden="true" />}

              {isSubmitting ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

export default ChangePasswordForm;
