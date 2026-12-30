import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchNotifications, markNotificationAsRead } from "../../features/notifications/notificationThunks.js";
import { requestCountRefresh } from "../../features/notifications/notificationSlice.js";
import NotificationItem from "./NotificationItem.jsx";
import { NotificationEmpty, NotificationError, NotificationSkeleton } from "./NotificationStates.jsx";

function NotificationList({ view = "dropdown" }) {
  const dispatch = useDispatch();
  const [retry, setRetry] = useState(0);
  const sessionId = useSelector((state) => state.auth.sessionId);
  const state = useSelector((state) => state.notifications);
  const { pendingReads, markAllLoading, mutationError, countError } = state;
  const history = view === "history";
  const list = history ? state.history : state;
  const { notifications, loading, error, pagination, listVersion } = list;
  const page = history ? list.page : 1;
  const status = history ? list.status : "all";

  useEffect(() => {
    if (!sessionId) return;
    const request = dispatch(fetchNotifications({ view, status, page, limit: 10 }));
    return () => request.abort();
  }, [dispatch, sessionId, view, status, page, listVersion, retry]);

  return (
    <>
      {countError && (
        <div role="alert" className="mx-4 my-3 rounded-lg bg-danger-bg p-3 text-sm text-danger-text">
          Unread count unavailable.{" "}
          <button
            type="button"
            className="font-semibold underline focus-visible:outline-2 focus-visible:outline-focus-ring"
            onClick={() => dispatch(requestCountRefresh())}
          >
            Retry count
          </button>
        </div>
      )}
      {mutationError && (
        <p role="alert" className="mx-4 my-3 rounded-lg bg-danger-bg p-3 text-sm text-danger-text">
          {mutationError}
        </p>
      )}
      {error ? (
        <NotificationError onRetry={() => setRetry((value) => value + 1)} />
      ) : !pagination || (loading && !notifications.length) ? (
        <NotificationSkeleton />
      ) : !notifications.length ? (
        <NotificationEmpty status={status} />
      ) : (
        notifications.map((notification) => (
          <NotificationItem
            key={notification._id}
            notification={notification}
            history={history}
            onRead={(id) => dispatch(markNotificationAsRead(id))}
            isReading={Boolean(pendingReads[notification._id]) || markAllLoading}
          />
        ))
      )}
    </>
  );
}

export default NotificationList;
