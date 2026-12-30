import { useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bell, ChevronLeft, ChevronRight } from "lucide-react";

import Button from "../../components/ui/Button.jsx";
import NotificationList from "../../components/notifications/NotificationList.jsx";
import NotificationActions from "../../components/notifications/NotificationActions.jsx";
import { changeHistoryQuery } from "../../features/notifications/notificationSlice.js";

const filters = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

function Notifications() {
  const dispatch = useDispatch();
  const listRef = useRef(null);
  const { history, unreadCount, countError } = useSelector((state) => state.notifications);
  const { page, pagination, status, loading, error } = history;

  const changePage = (nextPage) => {
    if (loading || nextPage < 1 || nextPage > pagination.totalPages) return;
    dispatch(changeHistoryQuery({ page: nextPage }));
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text sm:size-14">
            <Bell size={24} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl">
                Notifications
              </h1>
              <span role="status" className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary-text">
                {countError ? "Count unavailable" : `${unreadCount} unread`}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-text-secondary">
              Catch up on changes to your tasks, projects and team.
            </p>
          </div>
        </div>
        <NotificationActions />
      </header>

      <section
        ref={listRef}
        tabIndex={-1}
        aria-label="Notification history"
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-focus-ring"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 sm:px-5">
          <div role="group" aria-label="Filter notifications" className="grid w-full grid-cols-3 gap-1 rounded-xl bg-background p-1 sm:w-auto">
            {filters.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => {
                  if (value !== status) dispatch(changeHistoryQuery({ status: value }));
                }}
                className={`rounded-lg px-2 py-2.5 text-sm font-semibold motion-safe:transition-colors
                  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:px-5
                  ${status === value ? "bg-primary text-white shadow-sm" : "text-neutral-text hover:bg-surface-hover"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span role="status" className="px-1 text-xs font-medium text-text-secondary">
            {pagination && !error && !loading && (
              <>{pagination.total} {pagination.total === 1 ? "notification" : "notifications"} · Newest first</>
            )}
          </span>
        </div>

        <NotificationList view="history" />

        {pagination && pagination.total > 0 && !error && (
          <nav aria-label="Notification pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 sm:px-5">
            <span role="status" className="w-full text-center text-sm text-text-secondary sm:w-auto sm:text-left">
              Page {page} of {pagination.totalPages}
            </span>
            <div className="flex w-full justify-between gap-2 sm:w-auto">
              <Button variant="outline" disabled={loading || page <= 1} onClick={() => changePage(page - 1)}>
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </Button>
              <Button variant="outline" disabled={loading || page >= pagination.totalPages} onClick={() => changePage(page + 1)}>
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </section>
    </div>
  );
}

export default Notifications;
