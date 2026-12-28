import {
  Pencil,
  Trash2,
  CalendarDays,
  Eye,
  UserPlus,
  UserRound,
  ListTodo,
} from "lucide-react";

import { formatTaskDate, isTaskOverdue } from "../../utils/taskUtils.js";
import Avatar from "../ui/Avatar.jsx";
import Badge from "../ui/Badge.jsx";
import Select from "../ui/Select.jsx";

import {
  getTaskStatusOptions,
  TASK_PRIORITY_VARIANTS,
} from "../../constants/taskConstants.js";

// Task Identity
function TaskIdentity({ task }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
        <ListTodo size={21} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="wrap-anywhere font-semibold text-text-primary">
          {task.title}
        </p>

        <p className="mt-1 line-clamp-2 wrap-anywhere text-xs text-text-secondary">
          {task.description || "No description"}
        </p>
      </div>
    </div>
  );
}

// Task Status
function TaskStatus({ task, readOnly, canChangeStatus, onStatusChange }) {
  return (
    <Select
      aria-label={`Status of ${task.title}`}
      value={task.status}
      disabled={readOnly || !canChangeStatus(task)}
      onChange={(event) => onStatusChange(task, event.target.value)}
    >
      {getTaskStatusOptions(task.status).map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

// Task Priority
function TaskPriority({ task }) {
  return (
    <Badge variant={TASK_PRIORITY_VARIANTS[task.priority] || "default"} dot>
      <span className="capitalize">{task.priority}</span>
    </Badge>
  );
}

// Task Assignee
function TaskAssignee({ assignee, assignedTo }) {
  if (!assignee) {
    return (
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background">
          <UserRound size={16} aria-hidden="true" />
        </div>

        {assignedTo ? "User unavailable" : "Unassigned"}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="shrink-0">
        <Avatar
          src={assignee.avatar}
          name={assignee.name || "Unknown user"}
          size="sm"
          decorative
        />
      </div>

      <span className="wrap-anywhere text-sm font-medium text-text-primary">
        {assignee.name || "Unknown user"}
      </span>
    </div>
  );
}

// Task Due Date
function TaskDueDate({ task }) {
  const isOverdue = isTaskOverdue(task);

  return (
    <div>
      <div
        className={`flex items-center gap-2 whitespace-nowrap text-xs ${
          isOverdue ? "font-semibold text-danger-text" : "text-text-secondary"
        }`}
      >
        <CalendarDays size={15} aria-hidden="true" />
        {formatTaskDate(task.dueDate)}
      </div>

      {isOverdue && (
        <p className="mt-1 text-xs font-medium text-danger-text">Overdue</p>
      )}
    </div>
  );
}

// Task Actions
function TaskActions({
  task,
  onView,
  onEdit,
  onAssign,
  onDelete,
  canManageTasks,
  readOnly,
}) {
  const disabled = readOnly || !canManageTasks;

  const actionClass =
    "rounded-lg p-2.5 text-text-secondary motion-safe:transition-all motion-safe:duration-200 enabled:hover:bg-primary/10 enabled:hover:text-primary-text focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:bg-surface-hover";

  return (
    <div className="flex flex-wrap items-center gap-1 md:w-max md:flex-nowrap">
      <button
        type="button"
        title="View Task"
        aria-label={`View ${task.title}`}
        onClick={() => onView(task)}
        className={actionClass}
      >
        <Eye size={18} aria-hidden="true" />
      </button>

      <button
        type="button"
        title="Edit Task"
        aria-label={`Edit ${task.title}`}
        disabled={disabled}
        onClick={() => onEdit(task)}
        className={actionClass}
      >
        <Pencil size={17} aria-hidden="true" />
      </button>

      {onAssign && (
        <button
          type="button"
          title="Assign Task"
          aria-label={`Assign ${task.title}`}
          disabled={disabled}
          onClick={() => onAssign(task)}
          className={actionClass}
        >
          <UserPlus size={18} aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        title="Delete Task"
        aria-label={`Delete ${task.title}`}
        disabled={disabled}
        onClick={() => onDelete(task)}
        className="rounded-lg p-2.5 text-text-secondary motion-safe:transition-colors motion-safe:duration-200 enabled:hover:bg-danger-bg enabled:hover:text-danger-text focus-visible:outline-2 focus-visible:outline-danger-text disabled:cursor-not-allowed disabled:bg-surface-hover"
      >
        <Trash2 size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

// Resolve Task Assignee
function getTaskAssignee(assignedTo, membersById) {
  if (!assignedTo) return null;

  if (typeof assignedTo === "object") {
    const member = membersById.get(assignedTo._id || assignedTo.id);

    return member || (assignedTo.name ? assignedTo : null);
  }

  return membersById.get(assignedTo) || null;
}

function TaskTable({
  tasks = [],
  members = [],
  onEdit,
  onDelete,
  onStatusChange,
  onView,
  onAssign,
  canManageTasks = true,
  canChangeStatus = () => true,
  readOnly = false,
}) {
  // Member lookup for desktop and mobile
  const membersById = new Map(
    members
      .filter((member) => member?._id)
      .map((member) => [member._id, member]),
  );

  const statusProps = {
    readOnly,
    canChangeStatus,
    onStatusChange,
  };

  const actionProps = {
    onView,
    onEdit,
    onAssign,
    onDelete,
    canManageTasks,
    readOnly,
  };

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-border bg-background text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              {[
                "Task",
                "Status",
                "Priority",
                "Assignee",
                "Due Date",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="px-4 py-4 font-semibold"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {tasks.map((task) => {
              const assignee = getTaskAssignee(task.assignedTo, membersById);

              return (
                <tr
                  key={task._id}
                  className="motion-safe:transition-colors motion-safe:duration-200 hover:bg-background"
                >
                  <td className="px-4 py-4">
                    <TaskIdentity task={task} />
                  </td>

                  <td className="min-w-40 px-4 py-4">
                    <TaskStatus task={task} {...statusProps} />
                  </td>

                  <td className="px-4 py-4">
                    <TaskPriority task={task} />
                  </td>

                  <td className="px-4 py-4">
                    <TaskAssignee
                      assignee={assignee}
                      assignedTo={task.assignedTo}
                    />
                  </td>

                  <td className="px-4 py-4">
                    <TaskDueDate task={task} />
                  </td>

                  <td className="w-px px-3 py-4">
                    <TaskActions task={task} {...actionProps} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Task Cards */}
      <div className="space-y-3 md:hidden">
        {tasks.map((task) => {
          const assignee = getTaskAssignee(task.assignedTo, membersById);

          return (
            <article
              key={task._id}
              className="space-y-4 rounded-2xl border border-border bg-surface p-4 motion-safe:transition-colors hover:border-primary-text/30"
            >
              <TaskIdentity task={task} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <TaskPriority task={task} />
                <TaskDueDate task={task} />
              </div>

              <TaskAssignee assignee={assignee} assignedTo={task.assignedTo} />

              <TaskStatus task={task} {...statusProps} />

              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs font-medium text-text-secondary">
                  Actions
                </span>

                <TaskActions task={task} {...actionProps} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

export default TaskTable;
