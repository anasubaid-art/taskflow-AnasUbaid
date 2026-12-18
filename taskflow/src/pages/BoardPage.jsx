import { useState,useEffect, useRef } from "react";
import CreateTaskModal from "../components/CreateTaskModal";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useGetTasksByProjectQuery } from "../features/tasks/tasksApi";
import { useGetProjectsQuery } from "../features/projects/projectsapi";
import { useGetUsersQuery } from "../features/users/usersApi";
import TaskCard from "../components/TaskCard";
import { useUpdateTaskMutation } from "../features/tasks/tasksApi";
import { useDispatch, useSelector } from "react-redux";
import {
    setSearchTerm,
    setStatusFilter,
    setPriorityFilter,
    setAssigneeFilter,
    setSortBy,
    clearFilters,
} from "../features/filters/filtersSlice";
import{
    setDraggedTaskId as setBoardDraggedTaskId,
    setDragOverColumn as  setBoardDragOverColumn,
    clearDragState,
} from"../features/board/boardSlice";
import { selectFilteredAndSortedTasks } from "../features/filters/filtersSelector";
import { selectAllNormalizedTasks } from "../features/tasks/tasksAdapter";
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
    const [searchParams, setSearchParams] = useSearchParams();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const searchInputRef = useRef(null);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const dispatch = useDispatch();
    const {
        searchTerm,
        statusFilter,
        priorityFilter,
        assigneeFilter,
        sortBy,
    } = useSelector((state) => state.filters);
    const draggedTaskId = useSelector(
        (state) => state.board.draggedTaskId
    );
    const dragOverColumn  = useSelector(
        (state) => state.board.dragOverColumn
    );
    const [dragError, setDragError] = useState("");
    const [updatetask] = useUpdateTaskMutation();
    const navigate = useNavigate();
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
    const normalizedTasks = selectAllNormalizedTasks(null, tasks);
    const projectTasks = normalizedTasks.filter(
        (task) =>
            String(task.projectId) === String(projectId) &&
            !pendingDeleteIds.includes(String(task.id))
    );
    useEffect(() => {
        const trimer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(trimer);
    }, [searchTerm]);
    useEffect(() => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) {
            params.set("search", searchTerm);
        }
        if (statusFilter !== "all") {
            params.set("status", statusFilter);
        }
        if (priorityFilter !== "all") {
            params.set("priority", priorityFilter);
        }
        if (assigneeFilter !== "all") {
            params.set("assignee", assigneeFilter);
        }
        if (sortBy !== "default") {
            params.set("sort", sortBy);
        }
        setSearchParams(params, { replace: true });
    }, [
        searchTerm,
        statusFilter,
        priorityFilter,
        assigneeFilter,
        sortBy,
        setSearchParams
    ]);
    useEffect(() => {
        const handleKeyDown = (e) => {
            const target = e.target;
            const isTyping = 
            target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable;

            if (e.key === "Escape") {
                if  (isModalOpen) {
                    setIsModalOpen(false);
                }
                return;
            }
            if (isTyping) return;
            if (e.key.toLowerCase() === "n") {
                e.preventDefault();
                setIsModalOpen(true);
            }
            if (e.key === "/") {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isModalOpen]);
    const sortTasks = useSelector((state) =>
    selectFilteredAndSortedTasks(
        state,
        projectTasks,
        debouncedSearchTerm
    )
);
    const { data: projects = [] } = useGetProjectsQuery();
    const { data: users = [] } = useGetUsersQuery();
    const project = projects.find(
        (item) =>  String(item.id) === String(projectId)
    );
    const handleDragStart = (e, taskId) => {
        const draggedTask = projectTasks.find(
            (task) => String(task.id) === String(taskId)
        );
        dispatch(setBoardDraggedTaskId(taskId));
        e.dataTransfer.setData("text/plain", String(taskId));
        e.dataTransfer.effectAllowed = "move";
    };
    const handleDragOver = (e, columnId) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        dispatch(setBoardDragOverColumn(columnId));
    };
    const handleDragLeave = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            dispatch(setBoardDragOverColumn(null));
        }
    };
        const handleDropOnTask = async (e, targetTaskId, targetStatus) => {
            e.preventDefault();
            e.stopPropagation();
            const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
            if (!taskId || String(taskId) === String(targetTaskId)) {
                dispatch(clearDragState());
                return;
            };
            const draggedTask = projectTasks.find(
                (item) => String(item.id) === String(taskId)
            );
            if (draggedTask.status !== targetStatus) {
                await handleDrop(e, targetStatus);
                return;
            }
            const columnTasks = projectTasks
            .filter((item) => item.status === targetStatus)
            .sort((a, b) => (a.order || 0) - (b.order || 0));
            const reorderedTasks = columnTasks.filter(
                (item) => String(item.id) !== String(taskId)
            );
            const targetIndex = reorderedTasks.findIndex(
                (item) => String(item.id) === String(targetTaskId)
            );
            if (targetIndex === -1) {
                dispatch(clearDragState());
                return;
            }
            reorderedTasks.splice(targetIndex, 0, draggedTask);
            try {
                setDragError("");
                await Promise.all(
                    reorderedTasks.map((item, index) =>
                    updatetask({
                        id: item.id,
                        order: index,
                    }).unwrap()
                )
            );
        } catch (error) {
            console.error("Failed to reorder the task:", error);
            setDragError("Failed to reorder the task. Please try again");
        } finally {
            dispatch(clearDragState());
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
            dispatch(clearDragState());
            return;
        }
        const targetColumn = columns.find(
            (column) => column.id === newStatus
        );
        const targetColumnTasks = projectTasks.filter(
            (item) => item.status === newStatus &&
            String(item.id) !== String(task.id)
        );
        if (
            targetColumn?.limit &&
            targetColumnTasks.length >= targetColumn.limit
        ) {
            setDragError(
                `In Progress column is full! Maximum ${targetColumn.limit} tasks allowed.`
            );
            dispatch(clearDragState());
            return;
        }
        try {
            setDragError("");
            const targetColumnTasks = projectTasks
            .filter(
                (item) =>
                    item.status === newStatus &&
                String(item.id) !== String(task.id)
            )
            .sort((a, b) => (a.order || 0) - (b.order || 0));
            const newOrder = targetColumnTasks.length;
            await updatetask({
                id: task.id,
                status: newStatus,
                order: newOrder,
            }).unwrap();
        } catch (error) {
            console.error("Failed to move task", error);
            setDragError("The task could not be moved. Please try again.");
        } finally {
            dispatch(clearDragState());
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
            <div className="board-search">
                <input type="text" ref={searchInputRef} placeholder="Search tasks by title..." value={searchTerm} onChange={(e) => dispatch(setSearchTerm(e.target.value))}/>
            </div>
            <div className="board-filters">
                <select value={statusFilter} onChange={(e) => dispatch(setStatusFilter(e.target.value))}>
                    <option value="all">All Status</option>
                    <option value="todo">To Do</option>
                    <option value="inprogress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                </select>
                <select value={priorityFilter} onChange={(e) => dispatch(setPriorityFilter(e.target.value))}>
                    <option value="all">All Priorities</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
                <select value={assigneeFilter} onChange={(e) => dispatch(setAssigneeFilter(e.target.value))}>
                    <option value="all">All Assignees</option>
                    {users.map((user) => (
                        <option key={user.id} value={user.id}>
                            {user.name}
                        </option>
                    ))}
                </select>
                <button onClick={() => dispatch(clearFilters())}>
                    Clear Filters
                </button>
                <select value={sortBy} onChange={(e) => dispatch(setSortBy(e.target.value))}>
                    <option value="default">Default Order</option>
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="priority">Priority</option>
                    <option value="dueDate">Due Date</option>
                </select>
            </div>
            <div className="kanban-board">
                {columns.map((column) => {
                    const columnTasks = sortTasks.filter(
                        (task) => task.status === column.id
                    );
                    return (
                        <div className={`kanban-column ${
                            dragOverColumn === column.id ? "drag-over" : ""
                        }`}
                        key={column.id} onDragOver={(e)  => handleDragOver(e, column.id)} onDragLeave={handleDragLeave} onDrop={(e) => handleDrop(e, column.id)}>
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
                                        <TaskCard key={task.id} task={task} users={users} onDragStart={handleDragStart} onDragEnd={() => dispatch(clearDragState())} onDropOnTask={handleDropOnTask} />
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