import { useState } from "react";

import {
  Camera,
  Mail,
  CalendarDays,
  BadgeCheck,
  CircleAlert,
  Sparkles,
} from "lucide-react";

import { getInitials } from "../../utils/getInitials.js";

import AvatarModal from "./AvatarModal.jsx";

function ProfileHeader({ user, onUpload, onRemove, busy }) {
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const [failedImage, setFailedImage] = useState("");

  const isVerified = user?.emailVerificationStatus === "verified";

  const isPending = user?.emailVerificationStatus === "pending";

  const avatar = user?.avatar;

  const createdAt = user?.createdAt ? new Date(user.createdAt) : null;

  const memberSince =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Not available";
  return (
    <section
      aria-label="Profile overview"
      className="
        overflow-hidden rounded-2xl
        border border-border bg-surface
        shadow-sm
      "
    >
      {/* Cover Banner */}
      <div
        className="
          relative h-36 overflow-hidden
          bg-linear-to-br
          from-indigo-700 via-primary to-indigo-900
          sm:h-44 lg:h-48
        "
      >
        {/* Decorative Elements */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-20 -top-32
            size-80 rounded-full
            bg-white/10
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -bottom-32 right-20
            size-64 rounded-full
            bg-secondary/20
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -bottom-24 -left-16
            size-56 rounded-full
            bg-white/5
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            right-10 top-8
            size-28 rounded-full
            border border-white/15
          "
        />

        {/* Brand Content */}
        <div
          className="
            relative flex items-center
            justify-between gap-4
            p-5 sm:p-7
          "
        >
          <div
            className="
              flex items-center gap-2
              text-xs font-bold uppercase
              tracking-widest text-white
            "
          >
            <Sparkles size={17} aria-hidden="true" className="text-teal-300" />
            My Account
          </div>

          <span
            className="
              hidden text-sm font-medium
              text-white sm:block
            "
          >
            Plan. Collaborate. Deliver.
          </span>
        </div>
      </div>

      {/* Profile Content */}
      <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
        {/* Floating Avatar */}
        <div
          className="
            relative mx-auto -mt-14
            w-fit sm:mx-0 sm:-mt-16
          "
        >
          <div
            className="
              flex size-28 items-center
              justify-center overflow-hidden
              rounded-full border-[5px]
              border-surface bg-background
              shadow-lg sm:size-32
            "
          >
            {avatar && failedImage !== avatar ? (
              <img
                src={avatar}
                alt={`${user?.name || "User"} profile`}
                onError={() => setFailedImage(avatar)}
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
                  text-3xl font-extrabold
                  text-primary-text sm:text-4xl
                "
              >
                {getInitials(user?.name)}
              </div>
            )}
          </div>

          {/* Camera Button */}
          <button
            type="button"
            onClick={() => setIsAvatarModalOpen(true)}
            aria-label="Choose profile picture"
            aria-haspopup="dialog"
            disabled={busy}
            title="Choose profile picture"
            className="
              absolute bottom-1 right-1
              flex size-10 items-center
              justify-center rounded-full
              border-[3px] border-surface
              bg-primary text-white
              shadow-md
              hover:bg-primary-hover
              motion-safe:transition-all
              motion-safe:duration-200
              motion-safe:hover:scale-110
              motion-safe:active:scale-95
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-focus-ring
            "
          >
            <Camera size={18} aria-hidden="true" />
          </button>
        </div>

        {/* User Details */}
        <div
          className="
            mt-5 flex flex-col
            items-center justify-between
            gap-5 text-center
            sm:items-start sm:text-left
            lg:flex-row lg:items-center
          "
        >
          <div className="min-w-0 max-w-full">
            {/* Name and Verification Badge */}
            <div
              className="
                flex flex-wrap items-center
                justify-center gap-3
                sm:justify-start
              "
            >
              <h2
                className="
                  min-w-0 max-w-full wrap-anywhere
                  text-2xl font-extrabold
                  tracking-tight text-text-primary
                  sm:text-3xl
                "
              >
                {user?.name || "FlowPilot User"}
              </h2>

              {isVerified && (
                <span
                  className="
                    inline-flex items-center gap-1.5
                    rounded-full border
                    border-success-text/20 bg-success-bg
                    px-3 py-1
                    text-xs font-semibold
                    text-success-text
                  "
                >
                  <BadgeCheck size={15} aria-hidden="true" />
                  Verified
                </span>
              )}

              {isPending && (
                <span
                  className="
                    inline-flex items-center gap-1.5
                    rounded-full border
                    border-warning-text/20 bg-warning-bg
                    px-3 py-1
                    text-xs font-semibold
                    text-warning-text
                  "
                >
                  <CircleAlert size={15} aria-hidden="true" />
                  Unverified
                </span>
              )}
            </div>

            {/* Email */}
            <div
              className="
                mt-3 flex items-center
                justify-center gap-2
                text-sm text-neutral-text
                sm:justify-start
              "
            >
              <Mail size={17} aria-hidden="true" className="shrink-0" />

              <span className="min-w-0 wrap-anywhere">{user?.email}</span>
            </div>
          </div>

          {/* Member Since */}
          <div
            className="
              flex max-w-full shrink-0 items-center gap-3
              rounded-xl border border-border
              bg-background px-4 py-3
              text-left
            "
          >
            <div
              className="
                flex size-10 shrink-0
                items-center justify-center
                rounded-xl bg-primary/10
                text-primary-text
              "
            >
              <CalendarDays size={20} aria-hidden="true" />
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-text">
                Member since
              </p>

              <p className="mt-1 text-sm font-bold text-text-primary">
                {memberSince}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Avatar Management Modal */}
      <AvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        user={user}
        onUpload={onUpload}
        onRemove={onRemove}
      />
    </section>
  );
}

export default ProfileHeader;
