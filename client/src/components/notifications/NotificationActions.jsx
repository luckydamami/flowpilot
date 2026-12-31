import { useDispatch, useSelector } from "react-redux";
import { CheckCheck } from "lucide-react";
import Button from "../ui/Button.jsx";
import { markAllNotificationsAsRead } from "../../features/notifications/notificationThunks.js";

function NotificationActions({ compact = false }) {
  const dispatch = useDispatch();
  const { markAllLoading, unreadCount, pendingReads } = useSelector(
    (state) => state.notifications,
  );

  return (
    <Button
      variant={compact ? "ghost" : "outline"}
      size={compact ? "sm" : "md"}
      className={compact ? "text-primary-text" : "w-full sm:w-auto"}
      loading={markAllLoading}
      disabled={!unreadCount || Object.keys(pendingReads).length > 0}
      onClick={() => dispatch(markAllNotificationsAsRead())}
    >
      {!markAllLoading && <CheckCheck size={17} aria-hidden="true" />}
      {markAllLoading ? "Marking..." : "Mark all as read"}
    </Button>
  );
}

export default NotificationActions;
