import {
  Bell,
  ClipboardList,
  ArrowRightLeft,
  MessageSquare,
  UserPlus,
  UserMinus,
  ShieldCheck,
  CircleCheck,
  RefreshCw,
} from "lucide-react";

// Notification icon configuration
const notificationConfig = {
  task_assigned: {
    icon: ClipboardList,
    color: "bg-primary/10 text-primary-text",
  },

  task_reassigned: {
    icon: ArrowRightLeft,
    color: "bg-purple-text/10 text-purple-text",
  },

  task_status_updated: {
    icon: RefreshCw,
    color: "bg-info-bg text-info-text",
  },

  task_completed: {
    icon: CircleCheck,
    color: "bg-success-bg text-success-text",
  },

  comment_added: {
    icon: MessageSquare,
    color: "bg-secondary/10 text-secondary-text",
  },

  project_member_added: {
    icon: UserPlus,
    color: "bg-success-bg text-success-text",
  },

  project_member_removed: {
    icon: UserMinus,
    color: "bg-danger-bg text-danger-text",
  },

  project_role_updated: {
    icon: ShieldCheck,
    color: "bg-warning-bg text-warning-text",
  },
};

// Relative timestamp
const formatTime = (date) => {
  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "";

  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function NotificationItem({
  notification,
  onRead,
  isReading = false,
  history = false,
}) {
  const { _id, title, message, type, createdAt, readAt } = notification;

  const isUnread = !readAt;

  const config = Object.hasOwn(notificationConfig, type)
    ? notificationConfig[type]
    : {
        icon: Bell,
        color: "bg-primary/10 text-primary-text",
      };

  const Icon = config.icon;

  return (
    <button
      type="button"
      disabled={!isUnread || isReading || !onRead}
      aria-busy={isUnread && isReading}
      aria-label={
        isUnread
          ? `Mark as read: ${title}. ${message}`
          : `${title}. ${message}. Read`
      }
      onClick={() => onRead?.(_id)}
      className={`
        group relative flex w-full min-w-0 items-start gap-3
        border-b border-border px-4 py-4 text-left sm:px-5
        ${history ? "scroll-mt-24 sm:gap-4 sm:py-5" : ""}
        last:border-b-0
        motion-safe:transition-colors motion-safe:duration-200
        focus-visible:outline-2 focus-visible:-outline-offset-2
        focus-visible:outline-focus-ring
        enabled:cursor-pointer
        enabled:hover:bg-surface-hover
        ${isUnread ? "bg-primary/5" : "bg-surface"}
        ${isUnread && isReading ? "opacity-60" : ""}
      `}
    >
      {/* Notification Icon */}
      <span
        className={`
          flex size-10 shrink-0 items-center justify-center
          rounded-xl ${config.color}
        `}
      >
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
      </span>

      {/* Notification Content */}
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span
          className={`
            block text-sm leading-5
            ${
              isUnread
                ? "font-bold text-text-primary"
                : "font-medium text-neutral-text"
            }
          `}
        >
          {title}
        </span>

        <span
          className={`mt-1 block leading-5 text-neutral-text ${history ? "text-sm" : "text-xs"}`}
        >
          {message}
        </span>

        <time
          dateTime={createdAt}
          title={new Date(createdAt).toLocaleString("en-IN")}
          className="mt-1.5 inline-block text-xs text-neutral-text"
        >
          {formatTime(createdAt)}
        </time>
        {isUnread && (
          <span
            className={
              history
                ? "mt-1.5 block text-xs font-bold text-primary-text sm:ml-3 sm:inline-block"
                : "sr-only"
            }
          >
            {isReading ? "Marking as read…" : "Mark as read"}
          </span>
        )}
      </span>

      {/* Unread Indicator */}
      {isUnread && (
        <span className="mt-1.5 shrink-0">
          <span
            className="block size-2 rounded-full bg-primary-text"
            aria-hidden="true"
          />
          <span className="sr-only">Unread</span>
        </span>
      )}
    </button>
  );
}

export default NotificationItem;
