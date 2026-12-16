// userDashboardWidgetApi.ts
//
// Dashboard widgets (the `DashboardWidget` table) — the backend half of the
// "+ Add Widget" flow. Each widget row stores a single widget's display name
// and full config (serialized JSON) against a dashboard page (`pageId`), or
// the home dashboard when `pageId` is null. The whole /api/user namespace is
// session-protected, so no per-call auth here.

import {
  IUserDashboardWidget,
  IUserDashboardWidgetListResponse,
  IUserDashboardWidgetResponse,
  ICreateUserDashboardWidgetInput,
  IUpdateUserDashboardWidgetInput,
} from '@serviceops/interfaces';
import { baseApi } from './baseServices';

export interface IGetDashboardWidgetsParams {
  /** Owning dashboard page id. Omit / "null" / empty = the home dashboard. */
  pageId?: string | null;
}

export type ICreateDashboardWidgetInput = ICreateUserDashboardWidgetInput;
export type IUpdateDashboardWidgetInput = IUpdateUserDashboardWidgetInput;

export const userDashboardWidgetApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /**
     * GET /api/user/dashboard-widgets?pageId=<id>
     * A page's widgets, display-ordered. Omitting pageId (or passing "null")
     * returns the home dashboard's widgets.
     */
    getDashboardWidgets: builder.query<IUserDashboardWidget[], IGetDashboardWidgetsParams>({
      query: ({ pageId }) => ({
        url: '/api/user/dashboard-widgets',
        params: pageId ? { pageId } : undefined,
      }),
      transformResponse: (response: IUserDashboardWidgetListResponse) => response.data,
      providesTags: ['DashboardWidget'],
    }),

    /** POST /api/user/dashboard-widgets — create a widget for a page */
    createDashboardWidget: builder.mutation<IUserDashboardWidget, ICreateDashboardWidgetInput>({
      query: (body) => ({
        url: '/api/user/dashboard-widgets',
        method: 'POST',
        body,
      }),
      transformResponse: (response: IUserDashboardWidgetResponse) => response.data,
      invalidatesTags: ['DashboardWidget'],
    }),

    /** PUT /api/user/dashboard-widgets/:id — update a widget's name/config */
    updateDashboardWidget: builder.mutation<
      IUserDashboardWidget,
      IUpdateDashboardWidgetInput & { id: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/user/dashboard-widgets/${id}`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: IUserDashboardWidgetResponse) => response.data,
      invalidatesTags: ['DashboardWidget'],
    }),

    /** DELETE /api/user/dashboard-widgets/:id */
    deleteDashboardWidget: builder.mutation<void, { id: string }>({
      query: ({ id }) => ({
        url: `/api/user/dashboard-widgets/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['DashboardWidget'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDashboardWidgetsQuery,
  useCreateDashboardWidgetMutation,
  useUpdateDashboardWidgetMutation,
  useDeleteDashboardWidgetMutation,
} = userDashboardWidgetApi;
