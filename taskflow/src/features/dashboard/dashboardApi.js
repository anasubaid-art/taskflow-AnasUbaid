import { api } from "../../app/api";

export const dashboardApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getDashboardUsers: builder.query({
            query: () => "users",
        }),
        getRecentActivities: builder.query({
            query: () => "activities",
            providesTags: ["Activities"]
        }),
        createActivity: builder.mutation({
            query: (newActivity) => ({
                url: "activities",
                method: "POST",
                body: newActivity,
            }),
            invalidatesTags: ["Activities"],
        }),
    }),
});

export const {
    useGetDashboardUsersQuery,
    useGetRecentActivitiesQuery,
    useCreateActivityMutation,
} = dashboardApi;