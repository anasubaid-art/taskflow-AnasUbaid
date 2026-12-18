import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    searchTerm: "",
    statusFilter: "all",
    priorityFilter: "all",
    assigneeFilter: "all",
    sortBy: "default",
};

const filtersSlice = createSlice({
    name: "filters",
    initialState,
    reducers: {
        setSearchTerm: (state, action) => {
            state.searchTerm = action.payload;
        },
        setStatusFilter: (state, action) => {
            state.statusFilter = action.payload;
        },
        setPriorityFilter: (state, action) => {
            state.priorityFilter = action.payload;
        },
        setAssigneeFilter: (state, action) => {
            state.assigneeFilter = action.payload;
        },
        setSortBy: (state, action) => {
            state.sortBy = action.payload;
        },
        clearFilters: (state) => {
            state.searchTerm = "",
            state.statusFilter = "all",
            state.priorityFilter = "all",
            state.assigneeFilter = "all",
            state.sortBy = "default";
        },
    },
});

export const {
    setSearchTerm,
    setStatusFilter,
    setPriorityFilter,
    setAssigneeFilter,
    setSortBy,
    clearFilters,
} = filtersSlice.actions;

export default filtersSlice.reducer;