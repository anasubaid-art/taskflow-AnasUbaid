import { api } from "../../app/api";

export const tasksApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getTasksByProject: builder.query({
            query: () => "tasks",
            providesTags: ["Tasks"],
        }),
        createTask: builder.mutation({
            query: (newTask) => ({
                url: "tasks",
                method: "POST",
                body: newTask,
            }),
            invalidatesTags: ["Tasks"],
        }),
        updateTask: builder.mutation({
            query: ({ id, ...updateData }) => ({
                url: `tasks/${id}`,
                method: "PATCH",
                body: updateData,
            }),
            async onQueryStarted({ id, ...updatedData }, {dispatch, getState, queryFulfilled }) {
                const cachedQueries = api.util.selectInvalidatedBy(
                    getState(),
                    ["Tasks"]
                ).filter(
                    (query) => query.endpointName === "getTasksByProject"
                );
                const patchResults = cachedQueries.map(({ originalArgs }) =>
                dispatch(
                    api.util.updateQueryData(
                        "getTasksByProject",
                        originalArgs,
                        (draft) => {
                            const task = draft.find(
                                (item) => String(item.id) === String(id)
                            );
                            if (task) {
                                Object.assign(task, updatedData);
                            }
                        }
                    )
                )
              );
              try {
                await queryFulfilled;
              } catch {
                patchResults.forEach((patch) => patch.undo());
              }
            },
            invalidatesTags: ["Tasks"],
        }),
        deleteTask: builder.mutation({
            query: (id) => ({
                url: `tasks/${id}`,
                method: "DELETE",
            }),
            async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
                const cachedQueries = api.util.selectInvalidatedBy(
                    getState(),
                    ["Tasks"]
                ).filter(
                    (query) => query.endpointName === "getTasksByProject"
                );
                const patchResults = cachedQueries.map(({ originalArgs}) =>
                dispatch(
                    api.util.updateQueryData(
                        "getTasksByProject",
                        originalArgs,
                        (draft) => {
                            return draft.filter(
                                (task) => String(task.id) !== String(id)
                            );
                        }
                    )
                )
            );
            try {
                await queryFulfilled;
            } catch {
                patchResults.forEach((patch) => patch.undo());
            }
            },
            invalidatesTags: ["Tasks"],
        }),
    }),
});

export const {
    useGetTasksByProjectQuery,
    useCreateTaskMutation,
    useUpdateTaskMutation,
    useDeleteTaskMutation
} = tasksApi;