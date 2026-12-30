import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bell } from "lucide-react";

import { fetchUnreadCount } from "../../features/notifications/notificationThunks.js";

function NotificationBell({ onClick, isOpen = false }) {
  const dispatch = useDispatch();

  const { unreadCount, refreshVersion, countError } = useSelector(
    (state) => state.notifications,
  );

  const { isAuthenticated, sessionId } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!isAuthenticated) return;

    const request = dispatch(fetchUnreadCount());

    return () => {
      request.abort();
    };
  }, [dispatch, isAuthenticated, sessionId, refreshVersion]);

  return (
    <button
      type="button"
      onClick={onClick ?? (() => dispatch(fetchUnreadCount()))}
      aria-label={countError ? "Notifications, count unavailable" : `Notifications, ${unreadCount} unread`}
      aria-expanded={onClick ? isOpen : undefined}
      aria-controls={isOpen ? "notification-dropdown" : undefined}
      title={onClick ? "Notifications" : "Refresh notifications"}
      className={`
        group relative inline-flex size-10 shrink-0
        cursor-pointer items-center justify-center
        rounded-xl border border-border
        motion-safe:transition-all motion-safe:duration-200
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-focus-ring
        ${
          isOpen
            ? "bg-primary/10 text-primary-text"
            : "bg-surface text-text-secondary hover:bg-surface-hover hover:text-primary-text"
        }
      `}
    >
      {/* Bell Icon */}
      <Bell
        size={21}
        strokeWidth={1.9}
        aria-hidden="true"
        className="
          motion-safe:transition-transform
          motion-safe:duration-200
          motion-safe:group-hover:rotate-12
        "
      />

      {/* Unread Badge */}
      {!countError && unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="
            absolute -right-1.5 -top-1.5
            flex h-5 min-w-5 items-center justify-center
            rounded-full bg-danger px-1
            text-[10px] font-bold leading-none text-white
            ring-2 ring-surface
          "
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

export default NotificationBell;
