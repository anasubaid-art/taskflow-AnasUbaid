
import { api } from "../../app/api";

export const commentsApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getCommentsByTask: builder.query({
            query: () => "comments",
            transformResponse: (response, meta, taskId) => {
                return response.filter(
                    (comment) => String(comment.taskId) === String(taskId)
                );
            },
            providesTags: (result, error, taskId) => [
                { type: "Comments", id: taskId }
            ],
        }),

        createComment: builder.mutation({
            query: (newComment) => ({
                url: "comments",
                method: "POST",
                body: newComment,
            }),
            invalidatesTags: (result, error, newComment) => [
                { type: "Comments", id: newComment.taskId }
            ],
        }),
        deleteComment: builder.mutation({
            query: (id) => ({
            url: `comments/${id}`,
            method: "DELETE",
        }),
        invalidatesTags: (result, error, id) => ["Comments"],
       }),
       updateComment: builder.mutation({
        query: ({ id, ...updatedData }) => ({
            url: `comments/${id}`,
            method: "PATCH",
            body: updatedData,
        }),
        invalidatesTags: (result, error, { taskId }) => [
            { type: "Comments", id: taskId }
        ],
      }),
    }),
});

export const {
    useGetCommentsByTaskQuery,
    useCreateCommentMutation,
    useDeleteCommentMutation,
    useUpdateCommentMutation,
} = commentsApi;
