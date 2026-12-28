import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { ChevronDown, LogOut, LoaderCircle, UserRound } from "lucide-react";

import toast from "react-hot-toast";

import ThemeSwitcher from "../common/ThemeSwitcher.jsx";
import Avatar from "../ui/Avatar.jsx";

import { logoutUser } from "../../features/auth/authThunks.js";
import { ROUTES } from "../../constants/routes.js";

function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Authenticated user
  const user = useSelector((state) => state.auth.user);

  const loading = useSelector((state) => state.auth.loading);

  // Close dropdown and restore focus
  const closeDropdown = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // Navigate to profile
  const handleProfile = () => {
    closeDropdown();

    navigate(ROUTES.PROFILE);
  };

  // Logout
  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();

      setIsOpen(false);

      toast.success("Logged out successfully");

      navigate(ROUTES.LOGIN, {
        replace: true,
      });
    } catch (error) {
      toast.error(typeof error === "string" ? error : "Logout failed");
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="relative"
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsOpen(false);
        }
      }}
    >
      {/* Background Blur Overlay */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={closeDropdown}
          className="
            fixed inset-0 z-40
            bg-slate-900/20
            backdrop-blur-sm
          "
        />
      )}

      {/* Navbar Profile Trigger */}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? "account-panel" : undefined}
        aria-label={`User profile: ${user?.name || "User"}`}
        onClick={() => setIsOpen((prev) => !prev)}
        className="
          group relative z-50
          flex items-center gap-3
          rounded-xl p-1.5
          motion-safe:transition-colors
          motion-safe:duration-200
          hover:bg-background
          focus-visible:outline-2
          focus-visible:outline-focus-ring
        "
      >
        {/* Navbar Avatar */}
        <Avatar
          src={user?.avatar}
          name={user?.name}
          size="md"
          variant="primary"
          loading="eager"
          decorative
          className={`
            ring-2 ring-primary/15
            motion-safe:transition-all
            motion-safe:duration-200
            group-hover:ring-primary/40
            motion-safe:group-hover:scale-105
            ${isOpen ? "ring-primary/40" : ""}
          `}
        />

        {/* Navbar User Information */}
        <div className="hidden max-w-32 text-left md:block">
          <p className="truncate text-sm font-bold text-text-primary">
            {user?.name || "User"}
          </p>

          <p className="text-xs text-text-secondary">My workspace</p>
        </div>

        {/* Dropdown Arrow */}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`
            text-text-secondary
            motion-safe:transition-transform
            motion-safe:duration-200
            ${isOpen ? "rotate-180" : ""}
          `}
        />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          id="account-panel"
          className="
            absolute right-0 top-full z-50 mt-3
            w-72 max-w-[calc(100vw-2rem)]
            max-h-[calc(100dvh-6rem)]
            overflow-y-auto overscroll-contain
            rounded-2xl border border-border
            bg-surface shadow-xl
          "
        >
          {/* User Information */}
          <div className="border-b border-border p-4">
            <div className="flex items-center gap-3">
              {/* Dropdown Avatar */}
              <Avatar
                src={user?.avatar}
                name={user?.name}
                size="lg"
                variant="primary"
                loading="eager"
                showRing
                decorative
              />

              <div className="min-w-0 flex-1 wrap-anywhere">
                <p className="text-sm font-bold text-text-primary">
                  {user?.name || "FlowPilot User"}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {user?.email || "No email available"}
                </p>
              </div>
            </div>
          </div>

          {/* Theme Switcher */}
          <div className="border-b border-border p-4">
            <ThemeSwitcher />
          </div>

          {/* Account Actions */}
          <div className="p-2">
            <p
              className="
                px-3 py-2 text-[10px]
                font-bold uppercase
                tracking-widest text-text-secondary
              "
            >
              Account
            </p>

            {/* My Profile */}
            <button
              type="button"
              disabled={loading}
              onClick={handleProfile}
              className="
                flex w-full items-center gap-3
                rounded-xl px-3 py-3
                text-left text-sm font-semibold
                text-text-primary
                motion-safe:transition-colors
                motion-safe:duration-200
                hover:bg-primary/10
                hover:text-primary-text
                disabled:cursor-not-allowed
                disabled:opacity-50
                focus-visible:outline-2
                focus-visible:outline-focus-ring
              "
            >
              <UserRound size={18} aria-hidden="true" />
              My Profile
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="
                flex w-full items-center gap-3
                rounded-xl px-3 py-3
                text-left text-sm font-semibold
                text-danger-text
                motion-safe:transition-colors
                motion-safe:duration-200
                hover:bg-danger-bg
                disabled:cursor-not-allowed
                disabled:opacity-50
                focus-visible:outline-2
                focus-visible:outline-danger-text
              "
            >
              {loading ? (
                <LoaderCircle
                  size={18}
                  aria-hidden="true"
                  className="motion-safe:animate-spin"
                />
              ) : (
                <LogOut size={18} aria-hidden="true" />
              )}

              {loading ? "Logging out..." : "Sign Out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserDropdown;
