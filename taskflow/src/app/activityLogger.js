import { tasksApi } from "../features/tasks/tasksApi";
import { dashboardApi } from "../features/dashboard/dashboardApi";
import { api } from "./api";

const activityLogger = (store) => (next) => (action) => {
    const stateBefore = store.getState();
    if (tasksApi.endpoints.deleteTask.matchPending(action)) {
        const taskId = action.meta.arg.originalArgs;
        const apiState = stateBefore[api.reducerPath];
        const queries = Object.values(apiState?.queries || {});
        const task = queries
        .filter((query) => query?.endpointName === "getTasksByProject")
        .flatMap((query) => query.data || [])
        .find((item) => String(item.id) === String(taskId));
        if (task) {
            activityLogger.deletedTasks.set(String(taskId), task);
        }
    }
    const result = next(action);
    const user = store.getState().auth?.user;
    const logActivity = (activity) => {
        store.dispatch(
            dashboardApi.endpoints.createActivity.initiate({
                userId: user?.id,
                userName: user?.name || "Team Member",
                ...activity,
                createdAt: new Date().toISOString(),
            })
        );
    };
    if (tasksApi.endpoints.createTask.matchFulfilled(action)) {
        const task = action.payload;
        logActivity({
            action: "created",
            description: `Created task "${task.title}"`,
            taskId: task.id,
            projectId: task.projectId,
        });
    }
    if (tasksApi.endpoints.updateTask.matchFulfilled(action)) {
        const args = action.meta.arg.originalArgs;
        const task = action.payload || args;
        const isMove =
        Object.prototype.hasOwnProperty.call(args, "status") &&
        Object.prototype.hasOwnProperty.call(args, "order");

        logActivity({
            action: isMove ? "moved" : "updated",
            description: isMove
            ? `Moved task "${task.title || args.id}" to ${args.status}`
            : `Updated task "${task.title || args.id}"`,
            taskId: task.id || args.id,
            projectId: task.projectId,
        });
    }
    if (tasksApi.endpoints.deleteTask.matchFulfilled(action)) {
        const taskId = action.meta.arg.originalArgs;
        const task = activityLogger.deletedTasks.get(String(taskId));
        logActivity({
            action: "deleted",
            description: `Deleted task "${task?.title || taskId}"`,
            taskId,
            projectId: task?.projectId,
        });
        activityLogger.deletedTasks.delete(String(taskId));
    }
    return result;
};

activityLogger.deletedTasks = new Map();

export default activityLogger;