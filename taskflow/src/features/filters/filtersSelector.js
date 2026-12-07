import { createSelector } from "@reduxjs/toolkit";

const selectSearchTerm = (state) => state.filters.searchTerm;
const selectStatusFilter = (state) => state.filters.statusFilter;
const selectPriorityFilter = (state) => state.filters.priorityFilter;
const selectAssigneeFilter = (state) => state.filters.assigneeFilter;
const selectSortBy = (state) => state.filters.sortBy;
const selectProjectTasks = (state, projectTasks) => projectTasks;
const selectDebouncedSearch = (state, projectTasks, debouncedSearchTerm) =>
    debouncedSearchTerm;
export const selectFilteredAndSortedTasks = createSelector(
    [
        selectProjectTasks,
        selectSearchTerm,
        selectStatusFilter,
        selectPriorityFilter,
        selectAssigneeFilter,
        selectSortBy,
        selectDebouncedSearch,
    ],
    (
        projectTasks,
        searchTerm,
        statusFilter,
        priorityFilter,
        assigneeFilter,
        sortBy,
        debouncedSearchTerm
    ) => {
        const search = debouncedSearchTerm.trim().toLowerCase();
        const filteredTasks = projectTasks.filter((task) => {
            const matchesSearch = String(task.title ?? "")
            .toLowerCase()
            .includes(search);

            const matchesStatus = 
            statusFilter === "all" || task.status === statusFilter;
            const matchesPriority = 
            priorityFilter === "all" || task.priority === priorityFilter;
            const matchesAssignee = 
            assigneeFilter === "all" ||
            String(task.assigned) === String(assigneeFilter);
            return (
                matchesSearch &&
                matchesStatus &&
                matchesPriority &&
                matchesAssignee
            );
        });
        return [...filteredTasks].sort((a, b) => {
            if (sortBy === "newest") {
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            }
            if (sortBy === "oldest") {
                return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
            }
            if (sortBy === "priority") {
                const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
                return (priorityOrder[a.priority] ?? 4) -
                (priorityOrder[b.priority] ?? 4);
            }
            if (sortBy === "dueDate") {
                return new Date(a.dueDate || "9999-12-31") -
                new Date(b.dueDate || "9999-12-31");
            }
            return (a.order || 0) - (b.order || 0);
        });
    }
);

export const selectCompletedTasks = createSelector(
    [selectProjectTasks],
    (tasks) => tasks.filter((task) => task.status === "done")
);
export const selectInProgressTasks = createSelector(
    [selectProjectTasks],
    (tasks) => tasks.filter((task) => task.status === "inprogress")
);
export const selectToDoTasks = createSelector(
    [selectProjectTasks],
    (tasks) => tasks.filter((task) => task.status === "todo")
);
export const selectHighPriorityTasks = createSelector(
    [selectProjectTasks],
    (tasks) => tasks.filter((task) => task.priority === "high")
);