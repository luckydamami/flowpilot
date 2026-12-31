import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, Bell, X } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../constants/routes.js";
import { changeHistoryQuery } from "../../features/notifications/notificationSlice.js";

function NotificationDropdown({ onClose, children }) {
  const dispatch = useDispatch();
  const { unreadCount, countError, countLoading, history } = useSelector(
    (state) => state.notifications,
  );

  const viewAll = () => {
    if (history.status !== "all" || history.page !== 1) {
      dispatch(changeHistoryQuery({ status: "all" }));
    }
    onClose();
  };

  return (
    <section
      id="notification-dropdown"
      aria-label="Notifications"
      className="
    fixed inset-x-3 top-[72px] z-[70]
    flex max-h-[calc(100dvh-90px)] flex-col
    overflow-hidden rounded-2xl
    border border-border bg-surface
    shadow-xl shadow-black/10
    dark:shadow-black/30
    md:absolute md:inset-x-auto md:right-0
    md:top-full md:mt-3 md:w-[380px]
    md:max-h-[min(500px,calc(100dvh-100px))]
    motion-safe:transition-shadow
  "
    >
      {/* Header */}
      <div
        className="
          flex shrink-0 items-center justify-between
          gap-3 border-b border-border px-5 py-4
        "
      >
        <div className="flex items-center gap-3">
          {/* Bell Icon */}
          <div
            className="
              flex size-10 items-center justify-center
              rounded-xl bg-primary/10 text-primary-text
            "
          >
            <Bell size={20} aria-hidden="true" />
          </div>

          {/* Heading */}
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Notifications
            </h2>

            <p className="mt-0.5 text-xs text-text-secondary">
              {countError
                ? "Count unavailable"
                : unreadCount > 0
                  ? `${unreadCount} unread`
                  : countLoading
                    ? "Checking for updates…"
                    : "You're all caught up"}
            </p>
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="
            inline-flex size-9 shrink-0 cursor-pointer
            items-center justify-center rounded-lg
            text-text-secondary
            motion-safe:transition-colors
            hover:bg-surface-hover hover:text-text-primary
            focus-visible:outline-2
            focus-visible:outline-focus-ring
          "
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {/* Notification Content */}
      <div
        role="region"
        aria-label="Notification list"
        tabIndex={0}
        className="
    min-h-0 flex-1
    overflow-y-auto overflow-x-hidden
    overscroll-contain
    focus-visible:outline-2
    focus-visible:-outline-offset-2
    focus-visible:outline-focus-ring
  "
      >
        {children}
      </div>
      <Link
        to={ROUTES.NOTIFICATIONS}
        onClick={viewAll}
        className="flex shrink-0 items-center justify-center gap-2 border-t border-border
          px-4 py-3.5 text-sm font-bold text-primary-text hover:bg-surface-hover
          motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2
          focus-visible:outline-focus-ring"
      >
        View all notifications
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

export default NotificationDropdown;
