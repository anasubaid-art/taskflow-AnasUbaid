import { useSelector } from "react-redux";
import { useCreateActivityMutation } from "../features/dashboard/dashboardApi";
import { useState } from "react";
import CreateTaskModal from "../components/CreateTaskModal";
import { useParams, useNavigate } from "react-router-dom";
import { useGetTasksByProjectQuery } from "../features/tasks/tasksApi";
import { useGetProjectsQuery } from "../features/projects/projectsapi";
import { useGetUsersQuery } from "../features/users/usersApi";
import TaskCard from "../components/TaskCard";
import { useUpdateTaskMutation } from "../features/tasks/tasksApi";
import "../styles/board.css";

const columns = [
    {
        id: "todo",
        title: "To Do",
    },
    {
        id: "inprogress",
        title: "In Progress",
        limit: 5,
    },
    {
        id: "review",
        title: "In Review",
    },
    {
        id: "done",
        title: "Done"
    },
];

function BoardPage() {
    const { projectId } = useParams();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [draggedTaskId, setDraggedTaskId] = useState(null);
    const [dragOverColumn, setDragOverColumn] = useState(null);
    const [dragError, setDragError] = useState("");
    const [updatetask] = useUpdateTaskMutation();
    const [createActivity] = useCreateActivityMutation();
    const navigate = useNavigate();
    const currentUser = useSelector((state) => state.auth.user);
    const pendingDeletes = useSelector(
        (state) => state.ui.pendingDeletes
    );
    const pendingDeleteIds = pendingDeletes.map(
        (item) => String(item.taskId)
    );
    const {
        data: tasks = [],
        isLoading,
        isError,
        refetch,
    } = useGetTasksByProjectQuery(projectId);
    const projectTasks = tasks.filter(
        (task) =>
            String(task.projectId) === String(projectId) &&
            !pendingDeleteIds.includes(String(task.id))
    );
    const { data: projects = [] } = useGetProjectsQuery();
    const { data: users = [] } = useGetUsersQuery();
    const project = projects.find(
        (item) =>  String(item.id) === String(projectId)
    );
    const handleDragStart = (e, taskId) => {
        setDraggedTaskId(taskId);
        e.dataTransfer.setData("text/plain", String(taskId));
        e.dataTransfer.effectAllowed = "move";
    };
    const handleDragOver = (e, columnId) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDragOverColumn(columnId);
    };
    const handleDragLeave = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setDragOverColumn(null);
        }
    };
    const handleDrop = async (e, newStatus) => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
        if (!taskId) return;
        const task = projectTasks.find(
            (item) => String(item.id) === String(taskId)
        );
        if (!task || task.status === newStatus) {
            setDraggedTaskId(null);
            return;
        }
        const targetColumn = columns.find(
            (column) => column.id === newStatus
        );
        const targetColumnTasks = projectTasks.filter(
            (item) => item.status === newStatus
        );
        if (
            targetColumn?.limit &&
            targetColumnTasks.length >= targetColumn.limit
        ) {
            setDragError(
                `In Progress column is full! Maximum ${targetColumn.limit} tasks allowed.`
            );
            setDraggedTaskId(null);
            setDragOverColumn(null);
            return;
        }
        try {
            setDragError("");
            await updatetask({
                id: task.id,
                status: newStatus,
            }).unwrap();
            try {
                const oldColumn = columns.find(
                    (column) => column.id === task.status
                );
                const newColumn = columns.find(
                    (column) => column.id === newStatus
                );
                await createActivity({
                    userId: currentUser?.id,
                    userName: currentUser?.name || "Team member",
                    action: "moved",
                    description: `Moved "${task.title}" from ${oldColumn?.title} to ${newColumn?.title}`,
                    taskId: task.id,
                    projectId: task.projectId,
                    createdAt: new Date().toISOString()
                }).unwrap();
            } catch (activityError) {
                console.error("Failed to save activity:", activityError);
            }
        } catch (error) {
            console.error("Failed to move task", error);
            setDragError("The task could not be moved. Please try again.");
        } finally {
            setDraggedTaskId(null);
            setDragOverColumn(null);
        }
    };

    if (isLoading) {
        return (
            <div className="board-page">
                <p>Loading Board...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="board-page">
            <h1>Something went wrong</h1>
            <p>Failed to load tasks.</p>
            <button onClick={refetch}>Retry</button>
            </div>
        );
    }
    return (
        <div className="board-page">
            <div className="board-header">
                <div>
                    <button className="back-button" onClick={() => navigate("/projects")}>Back to Projects</button>
                    <h1>{project?.name || "kanban Board"}</h1>
                    <p>{project?.members?.length || 0} members {" . "} {projectTasks.length} tasks</p>
                </div>
                <button className="create-task-button" onClick={() => setIsModalOpen(true)}>+ Create Task</button>
            </div>
            {dragError && (
                <p className="error-message">{dragError}</p>
            )}
            <div className="kanban-board">
                {columns.map((column) => {
                    const columnTasks = projectTasks
                    .filter(
                        (task) => task.status === column.id
                    )
                    .sort(
                        (a, b) => (a.order || 0) - (b.order || 0)
                    );
                    return (
                        <div className={`kanban-column ${
                            dragOverColumn === column.id ? "drag-over" : ""
                        }`}
                        key={column.id} onDragOver={(e)  => handleDragOver(e, column.id)} onDrop={(e) => handleDrop(e, column.id)}>
                            <div className="column-header">
                                <h3>{column.title}</h3>
                                <div className="column-count">
                                    <span>
                                        {columnTasks.length}
                                    </span>
                                    {column.limit && (
                                        <span className="wip-limit">
                                            / {column.limit}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="column-tasks">
                                {columnTasks.length === 0 ? (
                                    <p className="empty-column">No tasks yet</p>
                                ) : (
                                    columnTasks.map((task) => (
                                        <TaskCard key={task.id} task={task} users={users} onDragStart={handleDragStart} />
                                    ))
                                )}
                            </div>
                            <button className="add-task-link" onClick={() => setIsModalOpen(true)}>+ Add task </button>
                        </div>
                    );
                })}
            </div>
            {isModalOpen && (
                <CreateTaskModal
                projectId={projectId} 
                onClose={() => setIsModalOpen(false)} />
            )}
        </div>
    );
}

export default BoardPage;