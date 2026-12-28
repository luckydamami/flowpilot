import { UserRound } from "lucide-react";
import Avatar from "../ui/Avatar.jsx";

function AssigneePreview({ members = [], assigneeId }) {
  const assignee = members.find((member) => member._id === assigneeId);

  return (
    <div
      className="mt-2 flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background px-3 py-2.5"
      aria-live="polite"
    >
      {assignee ? (
        <>
          <div className="shrink-0">
            <Avatar
              src={assignee.avatar}
              name={assignee.name || "Unknown user"}
              size="sm"
              decorative
            />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text-primary">
              {assignee.name || "Unknown user"}
            </p>

            <p className="text-xs text-text-secondary">Selected assignee</p>
          </div>
        </>
      ) : (
        <>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-text-secondary">
            <UserRound size={16} aria-hidden="true" />
          </div>

          <span className="text-sm text-text-secondary">
            {assigneeId ? "Current assignee unavailable" : "Unassigned"}
          </span>
        </>
      )}
    </div>
  );
}

export default AssigneePreview;
