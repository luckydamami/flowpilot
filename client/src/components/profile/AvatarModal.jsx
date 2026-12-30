import { useEffect, useRef, useState } from "react";

import { Camera, Upload, Trash2, ImagePlus, Info, X } from "lucide-react";

import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";

import { getInitials } from "../../utils/getInitials.js";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function AvatarModal({ isOpen, onClose, user, onUpload, onRemove }) {
  const fileInputRef = useRef(null);
  const chooseButtonRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);

  const [preview, setPreview] = useState("");

  const [error, setError] = useState("");

  const [isRemoving, setIsRemoving] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [failedImage, setFailedImage] = useState("");

  const [previewReady, setPreviewReady] = useState(false);

  const avatar = preview || user?.avatar;

  // Release temporary image URL
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Reset selected image
  const resetSelection = () => {
    setSelectedFile(null);
    setPreview("");
    setPreviewReady(false);
    setError("");
    setFailedImage("");
    setIsRemoving(false);
  };

  // Close modal
  const handleClose = () => {
    if (isSubmitting) return;

    resetSelection();

    onClose();
  };

  // Open file picker
  const handleChoosePhoto = () => {
    fileInputRef.current?.click();
  };

  // Validate selected image
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    resetSelection();

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are supported.");

      return;
    }

    if (file.size === 0) {
      setError("The selected image is empty.");

      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image size must not exceed 5 MB.");

      return;
    }

    setSelectedFile(file);

    setPreview(URL.createObjectURL(file));
  };

  // Upload selected avatar
  const handleUpload = async () => {
    if (!selectedFile || !previewReady || !onUpload || isSubmitting) {
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      await onUpload(selectedFile);

      resetSelection();

      onClose();
    } catch (error) {
      setError(typeof error === "string" ? error : "Unable to upload profile picture. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Remove existing avatar
  const handleRemove = async () => {
    if (!onRemove || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setError("");

      await onRemove();

      resetSelection();

      onClose();
    } catch (error) {
      setError(typeof error === "string" ? error : "Unable to remove profile picture. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isRemoving ? "Remove profile picture?" : "Profile Picture"}
      description={
        isRemoving
          ? "Your initials will replace your profile picture."
          : onUpload
            ? "Choose a photo to personalize your FlowPilot account."
            : "Preview a photo. Uploads are currently unavailable."
      }
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled={isSubmitting}
            onClick={isRemoving ? resetSelection : handleClose}
          >
            Cancel
          </Button>

          {isRemoving ? (
            <Button
              type="button"
              variant="danger"
              className="w-full sm:w-auto"
              loading={isSubmitting}
              disabled={!onRemove}
              onClick={handleRemove}
            >
              {!isSubmitting && <Trash2 size={17} aria-hidden="true" />}

              {isSubmitting ? "Removing..." : "Remove Photo"}
            </Button>
          ) : (
            <Button
              type="button"
              loading={isSubmitting}
              disabled={!selectedFile || !previewReady || !onUpload}
              className="w-full sm:w-auto"
              onClick={handleUpload}
            >
              {!isSubmitting && <Upload size={17} aria-hidden="true" />}

              {isSubmitting ? "Uploading..." : "Upload Photo"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        {/* Avatar Preview */}
        <div
          className="
            flex flex-col items-center
            justify-center gap-4
          "
        >
          <div className="relative">
            <div
              className="
                flex size-40 items-center
                justify-center overflow-hidden
                rounded-full border-4
                border-surface bg-background
                shadow-lg ring-4 ring-primary/15
                sm:size-44
              "
            >
              {avatar && failedImage !== avatar ? (
                <img
                  key={avatar}
                  src={avatar}
                  alt="Profile picture preview"
                  onLoad={() => {
                    if (preview) {
                      setPreviewReady(true);
                    }
                  }}
                  onError={() => {
                    setFailedImage(avatar);

                    if (preview) {
                      resetSelection();
                      setError("Unable to preview this image.");
                    }
                  }}
                  className="
                    size-full object-cover
                    motion-safe:transition-transform
                    motion-safe:duration-300
                    motion-safe:hover:scale-105
                  "
                />
              ) : (
                <div
                  className="
                    flex size-full items-center
                    justify-center bg-primary/10
                    text-5xl font-extrabold
                    text-primary-text
                  "
                >
                  {getInitials(user?.name)}
                </div>
              )}
            </div>

            {/* Camera Button */}
            {!isRemoving && (
              <button
                type="button"
                aria-label="Choose profile photo"
                disabled={isSubmitting}
                onClick={handleChoosePhoto}
                className="
                  absolute bottom-1 right-2
                  flex size-11 items-center
                  justify-center rounded-full
                  border-4 border-surface
                  bg-primary text-white
                  shadow-md hover:bg-primary-hover
                  motion-safe:transition-all
                  motion-safe:hover:scale-110
                  focus-visible:outline-2
                  focus-visible:outline-focus-ring
                "
              >
                <Camera size={19} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* User Name */}
          <div className="max-w-full text-center">
            <h3 className="wrap-anywhere text-lg font-bold text-text-primary">
              {user?.name || "FlowPilot User"}
            </h3>

            <p className="mt-1 wrap-anywhere text-sm text-text-secondary">
              {user?.email}
            </p>
          </div>
        </div>

        {/* File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {!isRemoving && (
          <>
            {/* Choose Photo Area */}
            <button
              type="button"
              ref={chooseButtonRef}
              onClick={handleChoosePhoto}
              disabled={isSubmitting}
              className="
                group flex w-full flex-col
                items-center justify-center
                gap-3 rounded-2xl
                border-2 border-dashed border-control-border
                bg-background px-4 py-6
                hover:border-primary-text
                hover:bg-primary/5
                motion-safe:transition-all
                motion-safe:duration-200
                focus-visible:outline-2
                focus-visible:outline-focus-ring
              "
            >
              <span
                className="
                  flex size-12 items-center
                  justify-center rounded-xl
                  bg-primary/10 text-primary-text
                  motion-safe:transition-transform
                  motion-safe:group-hover:scale-110
                "
              >
                <ImagePlus size={24} aria-hidden="true" />
              </span>

              <span className="text-sm font-bold text-primary-text">
                {selectedFile || user?.avatar
                  ? "Choose Another Photo"
                  : "Choose Photo"}
              </span>

              <span className="text-xs text-neutral-text">
                JPG, PNG or WebP • Maximum 5 MB
              </span>
            </button>

            {/* Selected File Information */}
            {selectedFile && (
              <div
                role="status"
                className="
                  flex items-center justify-between
                  gap-3 rounded-xl border
                  border-border bg-background p-3
                "
              >
                <div className="min-w-0">
                  <p className="wrap-anywhere text-sm font-semibold text-text-primary">
                    {selectedFile.name}
                  </p>

                  <p className="mt-1 text-xs text-neutral-text">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Discard selected image"
                  disabled={isSubmitting}
                  onClick={() => {
                    resetSelection();
                    chooseButtonRef.current?.focus();
                  }}
                  className="
                    shrink-0 rounded-lg p-2
                    text-text-secondary
                    hover:bg-danger-bg
                    hover:text-danger-text
                    focus-visible:outline-2
                    focus-visible:outline-focus-ring
                  "
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Image Recommendation */}
            <div
              className="
                flex items-start gap-2
                rounded-xl bg-primary/5
                p-3 text-xs leading-relaxed
                text-neutral-text
              "
            >
              <Info
                size={16}
                aria-hidden="true"
                className="shrink-0 text-primary-text"
              />

              <p>
                For best results, use a square image of at least 400 × 400
                pixels. Your photo will be automatically optimized.
              </p>
            </div>

            {/* Remove Photo */}
            {user?.avatar && !selectedFile && (
              <button
                type="button"
                disabled={isSubmitting || !onRemove}
                onClick={() => {
                  setError("");
                  setIsRemoving(true);
                }}
                className="
                  flex w-full items-center
                  justify-center gap-2
                  rounded-xl px-4 py-3
                  text-sm font-semibold
                  text-danger-text
                  enabled:hover:bg-danger-bg disabled:text-text-secondary
                  motion-safe:transition-colors
                  focus-visible:outline-2
                  focus-visible:outline-danger-text
                "
              >
                <Trash2 size={17} aria-hidden="true" />
                Remove Current Photo
              </button>
            )}
          </>
        )}

        {/* Remove Confirmation */}
        {isRemoving && (
          <div
            className="
              rounded-xl border border-danger-text/20
              bg-danger-bg p-4
              text-sm text-danger-text
            "
          >
            Are you sure you want to remove your current profile picture?
          </div>
        )}

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            className="
              rounded-xl bg-danger-bg
              p-3 text-sm font-medium
              text-danger-text
            "
          >
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

export default AvatarModal;
