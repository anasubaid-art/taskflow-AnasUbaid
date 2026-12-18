import { useState } from "react";
import { useCreateTaskMutation } from "../features/tasks/tasksApi";
import { useGetUsersQuery } from "../features/users/usersApi";
import { useGetProjectsQuery } from "../features/projects/projectsapi";

function CreateTaskModal({ projectId, onClose }) {
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("todo");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const { data: users = [] } = useGetUsersQuery();
  const { data: projects = [] } = useGetProjectsQuery();
  const [assigned, setAssigned] = useState("");
  const currentProject = projects.find(
    (project) => String(project.id) === String(projectId),
  );
  const projectMembers = users.filter((user) =>
    currentProject?.members?.includes(String(user.id)),
  );
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (title.trim().length < 3 || title.trim().length > 80) {
      setError("Title must be between 3 and 80 characters.");
      return;
    }
    try {
      await createTask({
        projectId,
        title: title.trim(),
        description,
        priority,
        status,
        dueDate,
        assigned,
        labels: [],
        order: 0,
      }).unwrap();
      onClose();
    } catch (err) {
      console.error("Create Task Error:", err);
      setError(
        err?.data?.message ||
          err?.error ||
          "Failed to create task. Please try again.",
      );
    }
  };

  return (
    <div className="task-modal-overlay">
      <div className="task-modal">
        <h2>Create New Task</h2>
        <form onSubmit={handleSubmit} className="task-form">
        <div className="form-field full-width">
          <label>Task Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter task title"
          />
        </div>
        <div className="form-field full-width">
          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter description"
          />
        </div>
        <div className="form-field">
          <label>Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div className="form-field">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="todo">To Do</option>
            <option value="inprogress">In Progress</option>
            <option value="review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div className="form-field">
          <label>Assign To</label>
          <select
            value={assigned}
            onChange={(e) => setAssigned(e.target.value)}
            required
          >
            <option value="">Select Member</option>
            {projectMembers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label>Due Date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
          {error && <p className="form-error full-width">{error}</p>}
          <div className="modal-actions full-width">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateTaskModal;
