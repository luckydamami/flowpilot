import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  UserRound,
  Mail,
  Pencil,
  Save,
  X,
  LockKeyhole,
  Info,
} from "lucide-react";

import useEditFocus from "./useEditFocus.js";

import Card from "../ui/Card.jsx";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

import { updateProfileSchema } from "../../features/profile/profileValidation.js";

function PersonalInfoForm({ user, onSave, busy }) {
  const [isEditing, setIsEditing] = useState(false);
  const [saveError, setSaveError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors, isDirty, isValid, isSubmitting },
  } = useForm({
    resolver: zodResolver(updateProfileSchema),

    mode: "onChange",

    values: {
      name: user?.name || "",
    },
  });

  const editButton = useEditFocus(isEditing, setFocus, "name");
  const name = useWatch({ control, name: "name" });
  const modified = isDirty && name.trim() !== user.name.trim();
  const saving = busy || isSubmitting;

  const onSubmit = async (data) => {
    if (!isEditing || !modified || saving) return;
    setSaveError("");
    try {
      const saved = await onSave(data.name);
      reset({ name: saved.name });
      setIsEditing(false);
    } catch (error) {
      setSaveError(typeof error === "string" ? error : "Unable to save your name. Try again.");
    }
  };

  // Enable editing
  const handleEdit = () => {
    reset({
      name: user?.name || "",
    });

    setIsEditing(true);
  };

  // Restore original information
  const handleCancel = () => {
    setSaveError("");
    reset({
      name: user?.name || "",
    });

    setIsEditing(false);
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
              rounded-xl bg-primary/10
              text-primary-text
            "
          >
            <UserRound size={22} aria-hidden="true" />
          </div>

          <div>
            <h2
              className="
                text-lg font-bold
                tracking-tight text-text-primary
              "
            >
              Personal Information
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              Manage your personal details.
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            ref={editButton}
            type="button"
            variant="outline"
            onClick={handleEdit}
            disabled={busy}
            className="
              w-full hover:border-primary-text
              hover:text-primary-text sm:w-auto
            "
          >
            <Pencil size={16} aria-hidden="true" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 space-y-6"
        noValidate
      >
        <div
          className="
            grid grid-cols-1
            gap-5 md:grid-cols-2
          "
        >
          {/* Full Name */}
          <div>
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              autoComplete="name"
              required={isEditing}
              aria-describedby={isEditing && !errors.name ? "profile-name-help" : undefined}
              readOnly={!isEditing || saving}
              startAdornment={<UserRound size={18} aria-hidden="true" />}
              error={errors.name?.message}
              {...register("name", { onChange: () => setSaveError("") })}
            />

            {isEditing && !errors.name && (
              <p id="profile-name-help" className="mt-2 text-xs text-text-secondary">
                Use between 2 and 60 characters.
              </p>
            )}
          </div>

          {/* Email Address */}
          <div>
            <Input
              label="Email Address"
              type="email"
              value={user?.email || ""}
              readOnly
              aria-describedby="profile-email-help"
              startAdornment={<Mail size={18} aria-hidden="true" />}
              endAdornment={<LockKeyhole size={16} aria-hidden="true" />}
            />

            <p
              id="profile-email-help"
              className="
                mt-2 flex items-center gap-1.5
                text-xs text-text-secondary
              "
            >
              <LockKeyhole size={13} aria-hidden="true" className="shrink-0" />
              Email address cannot be changed here.
            </p>
          </div>
        </div>

        {/* Unsaved Changes */}
        {isEditing && saveError && (
          <p role="alert" className="rounded-xl bg-danger-bg p-3 text-sm text-danger-text">
            {saveError}
          </p>
        )}

        {isEditing && modified && !saveError && (
          <div
            role="status"
            className="
              flex items-center gap-3
              rounded-xl border border-warning-text/20
              bg-warning-bg px-4 py-3 text-sm text-warning-text
            "
          >
            <Info size={18} aria-hidden="true" className="shrink-0" />

            <span>You have unsaved changes.</span>
          </div>
        )}

        {/* Form Actions */}
        {isEditing && (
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
              disabled={saving}
              className="w-full sm:w-auto"
            >
              <X size={17} aria-hidden="true" />
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              disabled={!isValid || !modified || saving}
              className="w-full sm:w-auto"
            >
              {!saving && <Save size={17} aria-hidden="true" />}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}

export default PersonalInfoForm;
