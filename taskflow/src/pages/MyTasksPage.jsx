import { useSelector } from "react-redux";
import { useGetTasksByProjectQuery } from "../features/tasks/tasksApi";
import { useGetUsersQuery } from "../features/users/usersApi";
import TaskCard from "../components/TaskCard";
import "../styles/my-tasks.css"

function MyTasksPage() {
    const user = useSelector((state) => state.auth.user);
    const { data: tasks = [], isLoading } = useGetTasksByProjectQuery();
    const { data: users = []} = useGetUsersQuery();
    const myTasks = tasks.filter(
        (task) => String(task.assigned) === String(user?.id)
    );
    if (isLoading) {
        return <p>Loading your tasks...</p>;
    }
    return (
        <div className="dashboard-page">
            <h1>My Tasks</h1>
            <p>Tasks assigned to you</p>
            <div className="my-tasks-grid">
                {myTasks.length > 0 ? (
                    myTasks.map((task) => (
                        <TaskCard key={task.id} task={task} users={users} />
                    ))
                ) : (
                    <p>No tasks Assigned to you.</p>
                )}
            </div>
        </div>
    );
}

export default MyTasksPage;