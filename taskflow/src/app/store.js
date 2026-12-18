import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import uiReducer from "../features/ui/uiSlice";
import boardReducer from "../features/board/boardSlice";
import filtersReducer from "../features/filters/filtersSlice";
import { api } from "./api";
import activityLogger from "./activityLogger";
import persistMiddleware from "./persistMiddleware";

const store = configureStore({
    reducer: {
        auth: authReducer,
        ui: uiReducer,
        board: boardReducer,
        filters: filtersReducer,
        [api.reducerPath]: api.reducer
    },
    middleware: (getDefaultMiddleware) => 
        getDefaultMiddleware().concat(
            api.middleware,
            activityLogger,
            persistMiddleware
        ),
});

export default store;