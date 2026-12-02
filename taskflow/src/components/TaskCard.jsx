import { useState } from "react";
import { useDeleteTaskMutation, useUpdateTaskMutation } from "../features/tasks/tasksApi";
function TaskCard({ task, users = [], onDragStart }) {
    const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();
    const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(task.title || "");
    const [description, setDescription] = useState(task.description || "");
    const [priority, setPriority] = useState(task.priority || "medium");
    const [status, setStatus] = useState(task.status || "todo");
    const [dueDate, setDueDate] = useState(task.dueDate || "");
    const [error, setError] = useState("");
    const [assigned, setAssigned] = useState(task.assigned || "");

    const assignedUser = users.find(
        (user) => String(user.id) === String(task.assigned)
    );
    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this task?"
        );
        if (!confirmDelete) return;
        try {
            await deleteTask(task.id).unwrap();
        } catch (error) {
            console.error("Failed to delete task:", error);
        }
    };
    const handleUpdate = async (e) => {
        e.preventDefault();

        if (title.trim().length < 3 || title.trim().length > 80) {
            setError("Title must be between 3 and 80 characters.");
            return;
        }
        try {
            setError("");
            await updateTask({
                id: task.id,
                title: title.trim(),
                description,
                priority,
                status,
                dueDate,
                assigned
            }).unwrap();
            setIsEditing(false);
        } catch (error) {
            console.error("Failed to update task:", error);
            setError("Failed to update task. Please try again.");
        }
    };
    if (isEditing) {
        return (
            <div className="task-card">
                <form onSubmit={handleUpdate}>
                    <h4>Edit Task</h4>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" />
                    <label>Priority</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                    <label>Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="todo">To Do</option>
                        <option value="inprogress">In Progress</option>
                        <option value="review">In Review</option>
                        <option value="done">Done</option>
                    </select>
                    <label>Due Date</label>
                    <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                    <label>Assigned Member</label>
                    <select value={assigned} onChange={(e) => setAssigned(e.target.value)}>
                        <option value="">Unassigned</option>
                        {users.map((user) => (
                            <option key={user.id} value={String(user.id)}>
                                {user.name}
                            </option>
                        ))}
                    </select>
                    {error && <p className="error-message">{error}</p>}
                    <button type="submit" disabled={isUpdating}>
                        {isUpdating ? "Updating..." : "Save Changes"}
                    </button>
                    <button type="button" onClick={() => {
                        setIsEditing(false);
                        setTitle(task.title || "");
                        setDescription(task.description || "");
                        setPriority(task.priority || "medium");
                        setStatus(task.status || "todo");
                        setDueDate(task.dueDate || "");
                        setAssigned(task.assigned || "");
                    }}>
                        Cancel
                    </button>
                </form>
            </div>
        );
    }
    return (
        <div className="task-card" onDragStart={(e) => onDragStart(e, task.id)} draggable >
            <h4>{task.title}</h4>
            <p>{task.description}</p>
            <span className={`priority priority-${task.priority}`}>{task.priority}</span>
            <p>Assigned to: {assignedUser?.name || "Unassigned"}</p>
            {task.dueDate && <p>Due: {task.dueDate}</p>}
            <button onClick={() => setIsEditing(true)}>Edit</button>
            <button onClick={handleDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Delete"}</button>
        </div>
    );
}

export default TaskCard;