import { useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  UserRound,
  ChevronRight,
  X,
} from "lucide-react";

import Brand from "../common/Brand.jsx";
import Avatar from "../ui/Avatar.jsx";

import { ROUTES } from "../../constants/routes.js";

// Sidebar navigation
const navigation = [
  {
    label: "Dashboard",
    path: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: "Projects",
    path: ROUTES.PROJECTS,
    icon: FolderKanban,
  },
  {
    label: "My Tasks",
    path: ROUTES.MY_TASKS,
    icon: ListTodo,
  },
  {
    label: "My Profile",
    path: ROUTES.PROFILE,
    icon: UserRound,
  },
];

function Sidebar({ isOpen, onClose }) {
  const user = useSelector((state) => state.auth.user);

  const closeButtonRef = useRef(null);

  // Manage mobile sidebar focus
  useEffect(() => {
    if (!isOpen) return;

    const trigger = document.activeElement;

    closeButtonRef.current?.focus();

    return () => trigger?.focus();
  }, [isOpen]);

  // Keep keyboard focus inside mobile sidebar
  const handleSidebarKeyDown = (event) => {
    if (
      event.key !== "Tab" ||
      !isOpen ||
      !closeButtonRef.current?.offsetWidth
    ) {
      return;
    }

    const controls = event.currentTarget.querySelectorAll("a[href], button");

    const first = controls[0];

    const last = controls[controls.length - 1];

    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();

      (event.shiftKey ? last : first).focus();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="
            fixed inset-0 z-40
            bg-modal-overlay
            backdrop-blur-sm
            lg:hidden
          "
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="workspace-sidebar"
        onKeyDown={handleSidebarKeyDown}
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 max-w-full flex-col
          overflow-y-auto overscroll-contain
          border-r border-border bg-surface
          transition-transform duration-300
          motion-reduce:transition-none
          lg:visible lg:translate-x-0

          ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full"}
        `}
      >
        {/* Brand */}
        <div
          className="
            flex h-20 shrink-0
            items-center justify-between
            border-b border-border px-5
          "
        >
          <Link
            to={ROUTES.DASHBOARD}
            onClick={onClose}
            className="
              rounded-lg
              focus-visible:outline-2
              focus-visible:outline-focus-ring
            "
          >
            <Brand showTagline />
          </Link>

          {/* Mobile Close Button */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="
              rounded-lg p-2
              text-text-secondary
              hover:bg-background
              hover:text-text-primary
              focus-visible:outline-2
              focus-visible:outline-focus-ring
              lg:hidden
            "
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="
            min-h-32 flex-1
            overflow-y-auto px-4 py-6
          "
        >
          <p
            className="
              mb-4 px-3 text-[11px]
              font-bold uppercase
              tracking-widest text-text-secondary
            "
          >
            Workspace
          </p>

          <div className="space-y-2">
            {navigation.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                end={path === ROUTES.DASHBOARD}
                className={({ isActive }) =>
                  `
                      relative flex items-center gap-3
                      rounded-xl px-4 py-3
                      text-sm font-semibold
                      motion-safe:transition-colors
                      motion-safe:duration-200
                      focus-visible:outline-2
                      focus-visible:outline-focus-ring

                      ${
                        isActive
                          ? "bg-primary/10 text-primary-text"
                          : "text-text-secondary hover:bg-background hover:text-text-primary"
                      }
                    `
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Active Navigation Indicator */}
                    {isActive && (
                      <span
                        className="
                            absolute inset-y-2 left-0
                            w-1 rounded-full
                            bg-primary-text
                          "
                      />
                    )}

                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.5 : 2}
                      aria-hidden="true"
                    />

                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-border p-4">
          <Link
            to={ROUTES.PROFILE}
            onClick={onClose}
            aria-label={`View profile of ${user?.name || "FlowPilot User"}`}
            className="
              group flex items-center gap-3
              rounded-xl border border-transparent
              bg-background p-3
              hover:border-primary/20
              hover:bg-primary/5
              motion-safe:transition-all
              motion-safe:duration-200
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-focus-ring
            "
          >
            {/* User Avatar */}
            <Avatar
              src={user?.avatar}
              name={user?.name}
              size="md"
              variant="primary"
              loading="eager"
              decorative
              className="
                ring-2 ring-primary/15
                group-hover:ring-primary/40
                motion-safe:transition-all
                motion-safe:duration-200
                motion-safe:group-hover:scale-105
              "
            />

            {/* User Information */}
            <div className="min-w-0 flex-1">
              <p
                className="
                  truncate text-sm font-bold
                  text-text-primary
                  group-hover:text-primary-text
                  motion-safe:transition-colors
                "
                title={user?.name}
              >
                {user?.name || "FlowPilot User"}
              </p>

              <p
                className="
                  mt-0.5 truncate text-xs
                  text-text-secondary
                "
                title={user?.email}
              >
                {user?.email || "My workspace"}
              </p>
            </div>

            {/* Profile Navigation Arrow */}
            <ChevronRight
              size={16}
              aria-hidden="true"
              className="
                shrink-0 text-text-secondary
                group-hover:text-primary-text
                motion-safe:transition-all
                motion-safe:duration-200
                motion-safe:group-hover:translate-x-0.5
              "
            />
          </Link>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
