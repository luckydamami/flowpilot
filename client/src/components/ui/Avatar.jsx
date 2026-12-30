import { useState } from "react";

import { getInitials } from "../../utils/getInitials.js";

// Avatar size variants
const sizes = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
  xl: "size-16 text-xl",
  "2xl": "size-20 text-2xl",
  "3xl": "size-28 text-3xl",
};

// Avatar color variants
const variants = {
  primary: "bg-primary/10 text-primary-text",

  secondary: "bg-secondary/10 text-teal-700 dark:text-teal-300",

  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",

  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300",

  danger: "bg-danger-bg text-danger-text",

  neutral: "bg-surface-hover text-text-secondary",
};

function Avatar({
  src = "",
  name = "",
  size = "md",
  variant = "primary",
  className = "",
  showRing = false,
  loading = "lazy",
  decorative = false,
}) {
  const [failedImage, setFailedImage] = useState("");

  const imageUrl = typeof src === "string" ? src.trim() : "";

  const displayName =
    typeof name === "string" && name.trim() ? name.trim() : "User";

  const initials = getInitials(displayName);

  const showImage = Boolean(imageUrl) && failedImage !== imageUrl;

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${displayName} profile picture`}
      aria-hidden={decorative || undefined}
      className={`
        relative inline-flex shrink-0
        select-none items-center justify-center
        overflow-hidden rounded-full
        font-bold uppercase
        motion-safe:transition-all
        motion-safe:duration-200

        ${sizes[size] || sizes.md}

        ${variants[variant] || variants.primary}

        ${
          showRing
            ? "ring-2 ring-primary/20 ring-offset-2 ring-offset-surface"
            : ""
        }

        ${className}
      `}
    >
      {showImage ? (
        <img
          key={imageUrl}
          src={imageUrl}
          alt=""
          loading={loading}
          decoding="async"
          draggable={false}
          onError={() => setFailedImage(imageUrl)}
          onLoad={() => setFailedImage("")}
          className="
            size-full object-cover
          "
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

export default Avatar;
