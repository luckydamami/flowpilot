import { Link, generatePath } from "react-router-dom";
import { Eye, CalendarDays, ListTodo, FolderKanban } from "lucide-react";

import Avatar from "../ui/Avatar.jsx";
import Badge from "../ui/Badge.jsx";
import Select from "../ui/Select.jsx";

import { ROUTES } from "../../constants/routes.js";

import {
  getTaskStatusOptions,
  TASK_PRIORITY_VARIANTS,
} from "../../constants/taskConstants.js";

import { formatTaskDate, isTaskOverdue } from "../../utils/taskUtils.js";

// Task Identity
function TaskIdentity({ task, currentUser }) {
  const assignedToId =
    typeof task.assignedTo === "object"
      ? task.assignedTo?._id || task.assignedTo?.id
      : task.assignedTo;

  const isAssignedToMe = currentUser?._id && assignedToId === currentUser._id;

  return (
    <div className="flex min-w-0 items-center gap-3">
      {isAssignedToMe ? (
        <div className="shrink-0">
          <Avatar
            src={currentUser.avatar}
            name={currentUser.name || "FlowPilot User"}
            size="md"
          />
        </div>
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text">
          <ListTodo size={20} aria-hidden="true" />
        </div>
      )}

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

// Project Link
function ProjectLink({ project }) {
  if (!project) {
    return (
      <span className="text-xs text-text-secondary">Project unavailable</span>
    );
  }

  return (
    <Link
      to={generatePath(ROUTES.PROJECT_DETAILS, {
        projectId: project._id,
      })}
      className="flex items-center gap-2 text-sm font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
    >
      <FolderKanban size={16} className="shrink-0" aria-hidden="true" />

      <span className="wrap-anywhere">{project.name}</span>
    </Link>
  );
}

// Task Status
function TaskStatus({ task, canUpdateStatus, onStatusChange }) {
  return (
    <Select
      aria-label={`Status of ${task.title}`}
      value={task.status}
      disabled={!canUpdateStatus(task)}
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

// Task Due Date
function TaskDueDate({ task }) {
  const overdue = isTaskOverdue(task);

  return (
    <div>
      <div
        className={`flex items-center gap-2 whitespace-nowrap text-xs ${
          overdue ? "text-danger-text" : "text-text-secondary"
        }`}
      >
        <CalendarDays size={15} aria-hidden="true" />
        {formatTaskDate(task.dueDate)}
      </div>

      {overdue && (
        <p className="mt-1 text-xs font-semibold text-danger-text">Overdue</p>
      )}
    </div>
  );
}

// View Task Button
function ViewButton({ task, onView }) {
  return (
    <button
      type="button"
      title="View task details"
      aria-label={`View ${task.title}`}
      onClick={() => onView(task)}
      className="rounded-lg p-2.5 text-text-secondary motion-safe:transition-colors hover:bg-primary/10 hover:text-primary-text focus-visible:outline-2 focus-visible:outline-focus-ring"
    >
      <Eye size={19} aria-hidden="true" />
    </button>
  );
}

function MyTaskTable({
  tasks = [],
  projects = [],
  currentUser = null,
  onView,
  onStatusChange,
  canUpdateStatus,
}) {
  // Project lookup for desktop and mobile
  const projectsById = new Map(
    projects
      .filter((project) => project?._id)
      .map((project) => [project._id, project]),
  );

  const statusProps = {
    canUpdateStatus,
    onStatusChange,
  };

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-border bg-background text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              {[
                "Task",
                "Project",
                "Status",
                "Priority",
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
              const project = projectsById.get(task.projectId);

              return (
                <tr
                  key={task._id}
                  className="motion-safe:transition-colors motion-safe:duration-200 hover:bg-background"
                >
                  <td className="px-4 py-4">
                    <TaskIdentity task={task} currentUser={currentUser} />
                  </td>

                  <td className="px-4 py-4">
                    <ProjectLink project={project} />
                  </td>

                  <td className="min-w-40 px-4 py-4">
                    <TaskStatus task={task} {...statusProps} />
                  </td>

                  <td className="px-4 py-4">
                    <TaskPriority task={task} />
                  </td>

                  <td className="px-4 py-4">
                    <TaskDueDate task={task} />
                  </td>

                  <td className="px-4 py-4">
                    <ViewButton task={task} onView={onView} />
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
          const project = projectsById.get(task.projectId);

          return (
            <article
              key={task._id}
              className="space-y-4 rounded-2xl border border-border bg-surface p-4"
            >
              <TaskIdentity task={task} currentUser={currentUser} />

              <ProjectLink project={project} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <TaskPriority task={task} />
                <TaskDueDate task={task} />
              </div>

              <div className="flex items-center gap-3 border-t border-border pt-3">
                <div className="min-w-0 flex-1">
                  <TaskStatus task={task} {...statusProps} />
                </div>

                <ViewButton task={task} onView={onView} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

export default MyTaskTable;
