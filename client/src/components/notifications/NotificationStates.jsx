import { BellOff, CircleAlert, RefreshCw } from "lucide-react";

// Loading Skeleton
export function NotificationSkeleton() {
  return (
    <div role="status" aria-label="Loading notifications">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            flex gap-3 border-b border-border
            px-5 py-4 last:border-0
            motion-safe:animate-pulse
          "
        >
          <div className="size-10 shrink-0 rounded-xl bg-border" />

          <div className="flex-1 space-y-2.5">
            <div className="h-3.5 w-2/3 rounded-md bg-border" />
            <div className="h-3 w-full rounded-md bg-border" />
            <div className="h-3 w-4/5 rounded-md bg-border" />
            <div className="h-2.5 w-1/4 rounded-md bg-border" />
          </div>
        </div>
      ))}

      <span className="sr-only">Loading notifications...</span>
    </div>
  );
}

// Empty State
export function NotificationEmpty({ status = "all" }) {
  const [title, description] = {
    all: ["No notifications yet", "Updates about your projects, tasks and team activity will appear here."],
    unread: ["You're all caught up", "You have no unread notifications."],
    read: ["No read notifications", "Notifications you mark as read will appear here."],
  }[status];
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div
        className="
          mb-4 flex size-16 items-center justify-center
          rounded-full bg-primary/10 text-primary-text
        "
      >
        <BellOff size={28} strokeWidth={1.6} aria-hidden="true" />
      </div>

      <h3 className="text-sm font-bold text-text-primary">
        {title}
      </h3>

      <p className="mt-2 max-w-64 text-xs leading-5 text-text-secondary">
        {description}
      </p>
    </div>
  );
}

// Error State
export function NotificationError({ onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center px-6 py-10 text-center"
    >
      <div
        className="
          mb-4 flex size-14 items-center justify-center
          rounded-full bg-danger-bg text-danger-text
        "
      >
        <CircleAlert size={26} aria-hidden="true" />
      </div>

      <h3 className="text-sm font-bold text-text-primary">
        Couldn't load notifications
      </h3>

      <p className="mt-2 text-xs text-text-secondary">
        Please check your connection and try again.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="
          mt-5 inline-flex cursor-pointer items-center gap-2
          rounded-lg bg-primary px-4 py-2.5
          text-xs font-semibold text-white
          transition-colors hover:bg-primary-hover
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-focus-ring
        "
      >
        <RefreshCw size={15} aria-hidden="true" />
        Try Again
      </button>
    </div>
  );
}
