import { api } from "../../app/api";

export const dashboardApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getDashboardUsers: builder.query({
            query: () => "users",
        }),
        getRecentActivities: builder.query({
            query: () => "activities",
        }),
    }),
});

export const {
    useGetDashboardUsersQuery,
    useGetRecentActivitiesQuery,
} = dashboardApi;