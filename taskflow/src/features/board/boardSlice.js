import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    selectedProjectId: null,
    draggedTaskId: null,
    dragOverColumn: null,
};

const boardSlice = createSlice({
    name: "board",
    initialState,
    reducers: {
        setSelectedProjectId: (state, action) => {
            state.selectedProjectId = action.payload;
        },
        setDraggedTaskId: (state, action) => {
            state.draggedTaskId = action.payload;
        },
        setDragOverColumn: (state, action) => {
            state.dragOverColumn = action.payload;
        },
        clearDragState: (state) => {
            state.draggedTaskId = null;
            state.dragOverColumn = null;
        },
    },
});

export const {
    setSelectedProjectId,
    setDraggedTaskId,
    setDragOverColumn,
    clearDragState,
} = boardSlice.actions;

export default boardSlice.reducer;