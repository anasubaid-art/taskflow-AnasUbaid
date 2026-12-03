import { useSelector, useDispatch } from "react-redux";
import { removeToast, cancelPendingDelete } from "../features/ui/uiSlice";
import { useEffect } from "react";
import { useDeleteTaskMutation } from "../features/tasks/tasksApi";
import { completePendingDelete } from "../features/ui/uiSlice";

function ToastItem({ toast }) {
    const dispatch = useDispatch();
    const [deleteTask] = useDeleteTaskMutation();
    useEffect(() => {
        if (!toast.taskId) {
            dispatch(removeToast(toast.id));
            return;
        }
        const timer = setTimeout(async () => {
            try {
                await deleteTask(toast.taskId).unwrap();
                dispatch(completePendingDelete(toast.taskId));
            } catch (error) {
                console.error("Failed to delete task:", error);
            }
            dispatch(removeToast(toast.id));
        }, 5000);
        return () => clearTimeout(timer);
    }, [toast.id, toast.taskId, dispatch, deleteTask]);
    const handleUndo = () => {
        dispatch(cancelPendingDelete(toast.taskId));
        dispatch(removeToast(toast.id));
    };
    return (
        <div className="toast">
            <span>{toast.message}</span>
            <button onClick={handleUndo}>Undo</button>
        </div>
    );
}
function ToastContainer() {
    const toasts = useSelector((state) => state.ui.toasts);

    return (
        <div className="toast-container">
        {toasts.map((toast) => (
           <ToastItem key={toast.id} toast={toast} />
        ))}
    </div>
    );
}

export default ToastContainer;