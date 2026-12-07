import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
    selectCompletedTasks,
    selectInProgressTasks,
    selectToDoTasks,
    selectHighPriorityTasks,
} from "../features/filters/filtersSelector";
import { useGetTasksByProjectQuery } from "../features/tasks/tasksApi";
import { useGetProjectsQuery } from "../features/projects/projectsapi";
import { useGetDashboardUsersQuery, useGetRecentActivitiesQuery } from "../features/dashboard/dashboardApi";
import { selectAllNormalizedTasks } from "../features/tasks/tasksAdapter";
import "../styles/dashboard.css";

function DashboardPage () {
    const { data: tasks = [], isLoading: tasksLoading, isError: tasksError } = useGetTasksByProjectQuery();
    const normalizedTasks = selectAllNormalizedTasks(null, tasks);
    const { data: projects = [], isLoading: projectsLoading } = useGetProjectsQuery();
    const { data: users = [] } = useGetDashboardUsersQuery();
    const {
        data: activities = [],
        isLoading: activitiesLoading,
        isError: activitiesError,
        refetch
    } = useGetRecentActivitiesQuery();
    const [selectedProject, setSelectedProject] = useState("all");
    const filteredTasks = useMemo(() => {
        return selectedProject === "all"
        ? normalizedTasks
        : normalizedTasks.filter(
            (task) => 
                String(task.projectId) === String(selectedProject)
        );
    }, [normalizedTasks, selectedProject]);
    const today = new Date().toISOString().split("T")[0];
    const completedTasks = useSelector((state) =>
        selectCompletedTasks(state, filteredTasks)
    );
    const inProgressTasks = useSelector((state) =>
        selectInProgressTasks(state, filteredTasks)
    );
    const todoTasks = useSelector((state) =>
    selectToDoTasks(state, filteredTasks)
    );
    const highPriorityTasks = useSelector((state) =>
    selectHighPriorityTasks(state, filteredTasks)
    );
    const overdueTasks = filteredTasks.filter(
        (task) => 
            task.status !== "done" &&
            task.dueDate &&
            task.dueDate < today
    );
    const completedPercentage = filteredTasks.length
    ? Math.round((completedTasks.length / filteredTasks.length) * 100)
    : 0;
    const getProjectProgress = (projectId) => {
        const projectTasks = filteredTasks.filter(
            (task) => String(task.projectId) === String(projectId)
        );
        const completed = projectTasks.filter(
            (task) => task.status === "done"
        ).length;
        return {
            completed,
            total: projectTasks.length,
            percentage: projectTasks.length
            ? Math.round((completed / projectTasks.length) * 100)
            : 0
    };
};
    const getMemberTasks = (userId) => {
        const memberTasks = filteredTasks.filter(
            (task) =>
                String(task.assigned) === String(userId) &&
            task.status !== "done"
        );
        return memberTasks.length;
    };
    const getUserName = (userId) => {
        return users.find(
            (user) => String(user.id) === String(userId)
        )?.name || "Unknown member";
    };
    const getInitials = (name) => {
        return name
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0,2)
        .toUpperCase();
    };
    const getDaysLate = (dueDate) => {
        const difference = 
        new Date(today + "T00:00:00") - 
        new Date(dueDate + "T00:00:00");
        return Math.floor(difference / (1000 * 60 * 60 * 24));
    };
    if (tasksLoading || projectsLoading) {
        return <div className="dashboard-loading">Loading dashboard...</div>;
    }
    return (
        <div className="dashboard-page">
        <div className="dashboard-header">
        <div>
        <h1>Dashboard</h1>
        <p>All projects . updated just now</p>
        </div>
        <select className="dashboard-project-select" value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}>
        <option value="all">All projects</option>
        {projects.map((project) => (
            <option key={project.id} value={project.id}>
                {project.name}
            </option>
        ))}
        </select>
        </div>
        <div className="dashboard-stats">
        <div className="stat-card">
        <span>Total Tasks</span>
        <h2>{filteredTasks.length}</h2>
        </div>
        <div className="stat-card">
        <span>Completed</span>
        <h2>{completedPercentage}<small>%</small></h2>
        </div>
        <div className="stat-card">
        <span>In Progress</span>
        <h2>{inProgressTasks.length}</h2>
        </div>
        <div className="stat-card">
            <span>To Do</span>
            <h2>{todoTasks.length}</h2>
        </div>
        <div className="stat-card">
            <span>High Priority</span>
            <h2>{highPriorityTasks.length}</h2>
        </div>
        <div className="stat-card">
        <span>Overdue</span>
        <h2 className="overdue-number">{overdueTasks.length}</h2>
        </div>
        </div>
        <div className="dashboard-grid">
        <section className="dashboard-card">
        <h3>Progress by projects</h3>
        {projects.map((project) => {
            const progress = getProjectProgress(project.id);
            return (
                <div className="project-progress" key={project.id}>
                <div className="progress-info">
                <span>
                <i style={{
                    backgroundColor: project.color || "#6D5EFC"
                }} />
                {project.name}
                </span>
                <span>
                {progress.completed} of {progress.total}
                &nbsp; . &nbsp;{progress.percentage}%
                </span>
                </div>
                <div className="progress-track">
                <div className="progress-fill" style={{
                    width: `${progress.percentage}%`,
                    backgroundColor: project.color || "#6D5EFC"
                }}/>
                </div>
            </div>
            );
        })}
        {projects.length === 0 && <p>No projects found.</p>}
        </section>
        <section className="dashboard-card">
        <h3>Open tasks per member</h3>
        {users.map((user) => {
            const openTasks = getMemberTasks(user.id);
            const maxTasks = Math.max(
                1,
                ...users.map((member) =>
                getMemberTasks(member.id)
            )
            );
            return (
                <div className="member-workload" key={user.id}>
                <div className="member-avatar">
                {getInitials(user.name)}
                </div>
                <div className="member-progress-content">
                <div className="member-info">
                <span>{user.name}</span>
                <span>{openTasks} open</span>
                </div>
                <div className="progress-track">
                <div className="progress-fill member-fill" style={{width: `${(openTasks / maxTasks) * 100}%`}}/>
                </div>
                </div>
                </div>
            );
        })}
        </section>
        <section className="dashboard-card">
        <div className="section-heading">
        <h3>Overdue tasks</h3>
        <span className="overdue-badge">{overdueTasks.length}</span>
        </div>
        {overdueTasks.map((task) =>(
            <div className="overdue-task" key={task.id}>
                <div>
                    <strong>{task.title}</strong>
                    <p>{projects.find(
                        (project) => 
                            String(project.id) === 
                            String(task.projectId)
                    )?.name || "Unknown project"}
                    {" . "}
                    {getUserName(task.assigned)}
                    </p>
                </div>
                <span>
                    {getDaysLate(task.dueDate)} days late
                </span>
            </div>
        ))}
        {overdueTasks.length === 0 && (
            <p>No overdue tasks.</p>
        )}
        </section>
        <section className="dashboard-card activity-card">
        <h3>Recent Activity</h3>
        {activitiesLoading ? (
            <p>Loading activities...</p>
        ) : activitiesError ? (
            <div className="activity-error">
            <p>Couldn't load recent activity.</p>
            <button onClick={refetch}>Retry</button>
            </div>
        ) : activities.length === 0 ? (
            <div className="activity-empty">
            <p>No recent activity yet.</p>
            </div>
        ) : (
            activities.map((activity) => (
                <div className="activity-item" key={activity.id}>
                    <strong>{activity.userName || "Team member"}</strong>
                    <p>{activity.description || activity.action}</p>
                </div>
            ))
        )}
        </section>
        </div>
        </div>
    );
}

export default DashboardPage;