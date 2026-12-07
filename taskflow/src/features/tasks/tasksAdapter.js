import { createEntityAdapter, createSelector } from "@reduxjs/toolkit";

export const tasksAdapter = createEntityAdapter({
    selectId: (task) => task.id,
});
const initialState = tasksAdapter.getInitialState();
export const selectTasksEntityState = createSelector(
    [(state, tasks) => tasks],
    (tasks) => tasksAdapter.setAll(initialState, tasks ?? [])
);
const adapterSelectors = tasksAdapter.getSelectors();
export const selectAllNormalizedTasks = createSelector(
    [selectTasksEntityState],
    adapterSelectors.selectAll
);
export const selectTasksById = createSelector(
    [selectTasksEntityState, (state, tasks, taskId) => taskId],
    (entityState, taskId) => adapterSelectors.selectById(entityState, taskId)
);