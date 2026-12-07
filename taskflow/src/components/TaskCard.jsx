import { useGetRecentActivitiesQuery } from "../features/dashboard/dashboardApi";
import { useState } from "react";
import { useDeleteTaskMutation, useUpdateTaskMutation } from "../features/tasks/tasksApi";
import { useGetCommentsByTaskQuery, useCreateCommentMutation, useDeleteCommentMutation, useUpdateCommentMutation } from "../features/comments/commentsApi";
import { useSelector, useDispatch } from "react-redux";
import { addToast, addPendingDelete } from "../features/ui/uiSlice";
import "../styles/task-drawer.css";

function TaskCard({ task, users = [], onDragStart, onDragEnd, onDropOnTask }) {
    const dispatch = useDispatch();
    const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();
    const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
    const [isEditing, setIsEditing] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
    const {
        data: allActivities = [],
        isLoading: activitiesLoading
    } = useGetRecentActivitiesQuery(undefined, {
        skip: !showDetails,
    });
    const taskActivities = allActivities.filter(
        (activity) => String(activity.taskId) === String(task.id)
    );
    const [title, setTitle] = useState(task.title || "");
    const [description, setDescription] = useState(task.description || "");
    const [priority, setPriority] = useState(task.priority || "medium");
    const [status, setStatus] = useState(task.status || "todo");
    const [dueDate, setDueDate] = useState(task.dueDate || "");
    const [error, setError] = useState("");
    const [assigned, setAssigned] = useState(task.assigned || "");
    const currentUser = useSelector((state) => state.auth.user);
    const [commentText, setCommentText] = useState("");
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editCommentText, setEditCommentText] = useState("");
    const {
        data: comments = [],
        isLoading: commentsLoading
    } = useGetCommentsByTaskQuery(task.id, {
        skip: !showDetails,
    });
    const [createComment, { isLoading: isAddingComment }] =
        useCreateCommentMutation();
    const [deleteComment, { isLoading: isDeletingComment }] =
        useDeleteCommentMutation();
    const [updateComment, { isLoading: isUpdatingComment }] =
        useUpdateCommentMutation();
    const assignedUser = users.find(
        (user) => String(user.id) === String(task.assigned),
    );
    const handleDelete = () => {
        dispatch(addPendingDelete({
            taskId: task.id,
            task: task,
        }));
        dispatch(addToast({
            message: "Task deleted",
            taskId: task.id,
        }));
    };
    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!commentText.trim()) return;
        try {
            await createComment({
                taskId: String(task.id),
                userId: String(currentUser?.id || ""),
                userName: currentUser?.name || "Team member",
                text: commentText.trim(),
                createdAt: new Date().toISOString(),
            }).unwrap();

            setCommentText("");
        } catch (error) {
            console.error("Failed to add comment:", error);
        }
    };
    const handleAddSubtask = async () => {
        if (!newSubtaskTitle.trim()) return;
        const newSubtask = {
            id: crypto.randomUUID(),
            title: newSubtaskTitle.trim(),
            completed: false,
        };
        try {
            await updateTask({
                id: task.id,
                subtasks: [
                    ...(task.subtasks || []),
                    newSubtask,
                ],
            }).unwrap();
            setNewSubtaskTitle("");
        } catch (error) {
            console.error("Failed to add subtask:", error);
        }
    };
    const handleToggleSubtask = async (subtaskId) => {
        const updatedSubtasks = (task.subtasks || []).map((subtask) =>
            subtask.id === subtaskId
                ? { ...subtask, completed: !subtask.completed }
                : subtask
        );
        try {
            await updateTask({
                id: task.id,
                subtasks: updatedSubtasks,
            }).unwrap();
        } catch (error) {
            console.error("failed to update suubtask:", error);
        }
    };
    const handleUpdateComment = async (comment) => {
        if (!editCommentText.trim()) return;
        try {
            await updateComment({
                id: comment.id,
                taskId: String(task.id),
                text: editCommentText.trim(),
            }).unwrap();
            setEditingCommentId(null);
            setEditCommentText("");
        } catch (error) {
            console.error("Failed to update comment:", error);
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
                assigned,
            }).unwrap();
            setIsEditing(false);
        } catch (error) {
            console.error("Failed to update task:", error);
            setError("Failed to update task. Please try again.");
        }
    };
    const subtasks = task.subtasks || [];
    const completedSubtasks = subtasks.filter(
        (subtask) => subtask.completed
    ).length;
    const subtaskProgress = subtasks.length
        ? (completedSubtasks / subtasks.length) * 100
        : 0;
    if (isEditing) {
        return (
            <div className="task-card">
                <form onSubmit={handleUpdate}>
                    <h4>Edit Task</h4>
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Task title"
                    />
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
                    <label>Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="todo">To Do</option>
                        <option value="inprogress">In Progress</option>
                        <option value="review">In Review</option>
                        <option value="done">Done</option>
                    </select>
                    <label>Due Date</label>
                    <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                    />
                    <label>Assigned Member</label>
                    <select
                        value={assigned}
                        onChange={(e) => setAssigned(e.target.value)}
                    >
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
                    <button
                        type="button"
                        onClick={() => {
                            setIsEditing(false);
                            setTitle(task.title || "");
                            setDescription(task.description || "");
                            setPriority(task.priority || "medium");
                            setStatus(task.status || "todo");
                            setDueDate(task.dueDate || "");
                            setAssigned(task.assigned || "");
                        }}
                    >
                        Cancel
                    </button>
                </form>
            </div>
        );
    }
    return (
        <div
            className="task-card"
            draggable={!showDetails}
            onDragStart={(e) => {
                if (showDetails) {
                    e.preventDefault();
                    return;
                }
                onDragStart?.(e, task.id);
            }}
            onDragEnd={() => onDragEnd?.()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.stopPropagation();
                onDropOnTask?.(e, task.id, task.status);
            }}
        >
            <h4>{task.title}</h4>
            <p>{task.description}</p>
            {(task.subtasks || []).length > 0 && (
                <div className="subtask-progress">
                    <div className="subtask-progress-info">
                        <span>
                            {completedSubtasks}/{subtasks.length} Subtasks
                        </span>
                        <span>{Math.round(subtaskProgress)}%</span>
                    </div>
                    <div className="subtask-progress-track">
                        <div
                            className="subtask-progress-fill"
                            style={{ width: `${subtaskProgress}%` }}
                        />
                    </div>
                </div>
            )}
            <div className="my-task-meta">
            <button onClick={() => setShowDetails(true)}>View Details</button>
            <span className={`priority priority-${task.priority}`}>
                {task.priority}
            </span>
            </div>
            <div  className="my-task-info">
            <p>Assigned to: {assignedUser?.name || "Unassigned"}</p>
            {task.dueDate && (
            <p>Due: {task.dueDate}</p>
            )}
            </div>
            <div className="my-task-actions">
            <button onClick={() => setIsEditing(true)}>Edit</button>
            <button onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "Deleting..." : "Delete"}
            </button>
            </div>
            {showDetails && (
                <div className="task-drawer-overlay">
                    <div className="task-details-drawer">
                        <button
                            className="drawer-close"
                            onClick={() => setShowDetails(false)}
                        >
                            ✕
                        </button>

                        <h2>Task Details</h2>

                        <h3>{task.title}</h3>
                        <p>{task.description || "No description available"}</p>

                        <p>
                            <strong>Status:</strong> {task.status}
                        </p>
                        <p>
                            <strong>Priority:</strong> {task.priority}
                        </p>
                        <p>
                            <strong>Assigned To:</strong> {assignedUser?.name || "Unassigned"}
                        </p>
                        <p>
                            <strong>Due Date:</strong> {task.dueDate || "Not set"}
                        </p>
                        <div className="task-comments">
                            <h3>Comments ({comments.length})</h3>

                            {commentsLoading ? (
                                <p>Loading comments...</p>
                            ) : comments.length === 0 ? (
                                <p>No comments yet. Be the first to comment!</p>
                            ) : (
                                comments.map((comment) => (
                                    <div className="comment-item" key={comment.id}>
                                        <strong>{comment.userName}</strong>

                                        {editingCommentId === comment.id ? (
                                            <>
                                                <textarea
                                                    value={editCommentText}
                                                    onChange={(e) => setEditCommentText(e.target.value)}
                                                    rows={3}
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateComment(comment)}
                                                    disabled={isUpdatingComment || !editCommentText.trim()}
                                                >
                                                    {isUpdatingComment ? "Saving..." : "Save"}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCommentId(null);
                                                        setEditCommentText("");
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <p>{comment.text}</p>

                                                <small>
                                                    {new Date(comment.createdAt).toLocaleString()}
                                                </small>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCommentId(comment.id);
                                                        setEditCommentText(comment.text);
                                                    }}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => deleteComment(comment.id)}
                                                    disabled={isDeletingComment}
                                                >
                                                    {isDeletingComment ? "Deleting..." : "Delete Comment"}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                ))
                            )}
                            <form onSubmit={handleAddComment}>
                                <textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder="Write a comment..."
                                    rows={3}
                                />
                                <button type="submit" disabled={isAddingComment || !commentText.trim()}>
                                    {isAddingComment ? "Adding..." : "Add Comment"}
                                </button>
                            </form>
                        </div>
                        <div className="task-subtasks">
                            <h3>Subtasks</h3>
                            <div className="subtask-progress">
                                <div className="subtask-progress-info">
                                    <span>{completedSubtasks}/{subtasks.length} completed</span>
                                    <span>{Math.round(subtaskProgress)}%</span>
                                </div>
                                <div className="subtask-progress-track">
                                    <div
                                        className="subtask-progress-fill"
                                        style={{ width: `${subtaskProgress}%` }}
                                    />
                                </div>
                            </div>
                            <div className="subtask-input">
                                <input type="text" placeholder="Add a Subtask..." value={newSubtaskTitle} onChange={(e) => setNewSubtaskTitle(e.target.value)} />
                                <button onClick={handleAddSubtask}>Add</button>
                            </div>
                            {(task.subtasks || []).length === 0 ? (
                                <p>No subtasks yet.</p>
                            ) : (
                                (task.subtasks || []).map((subtask) => (
                                    <label key={subtask.id} className="subtask-item">
                                        <input type="checkbox" checked={subtask.completed} onChange={() => handleToggleSubtask(subtask.id)} />
                                        <span>{subtask.title}</span>
                                    </label>
                                ))
                            )}
                        </div>
                        <div className="task-activity">
                            <h3>Activity Timeline</h3>
                            {activitiesLoading ? (
                                <p>Loading activities...</p>
                            ) : taskActivities.length === 0 ? (
                                <p>No activity recorded for this task yet.</p>
                            ) : (
                                taskActivities
                                    .slice()
                                    .sort(
                                        (a, b) =>
                                            new Date(b.createdAt) - new Date(a.createdAt)
                                    )
                                    .map((activity) => (
                                        <div className="activity-item" key={activity.id}>
                                            <strong>{activity.userName || "Team member"}</strong>
                                            <p>{activity.description}</p>
                                            <small>
                                                {new Date(activity.createdAt).toLocaleString()}
                                            </small>
                                        </div>
                                    ))
                            )}
                        </div>
                        <button
                            onClick={() => {
                                setShowDetails(false);
                                setIsEditing(true);
                            }}
                        >
                            Edit Task
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default TaskCard;
