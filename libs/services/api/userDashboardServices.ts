// userDashboardApi.ts
//
// Named dashboard pages (the `UserDashboard` table). The whole /api/user
// namespace is session-protected (cookie session, credentials: 'include' on
// baseApi), so no per-call auth. These back the dashboard's "+ New" button
// (create a page by name) and the "Search…" field (find a page by name).

import {
  IUserDashboard,
  IUserDashboardResponse,
  IUserDashboardListResponse,
} from '@serviceops/interfaces';
import { baseApi } from './baseServices';

export interface IDashboardPageSearchParams {
  /** Case-insensitive name filter. Empty string returns all pages. */
  name?: string;
}

export interface ICreateDashboardPageInput {
  /** Display name, e.g. "Billing Overview". key/path are derived server-side. */
  name: string;
  /** Optional rich-text (markdown-like) description. */
  description?: string;
}

export interface IUpdateDashboardPageInput {
  name: string;
  /** Optional rich-text (markdown-like) description. */
  description?: string;
}

export const userDashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /api/user/dashboard-pages — all named pages */
    getDashboardPages: builder.query<IUserDashboard[], void>({
      query: () => `/api/user/dashboard-pages`,
      transformResponse: (response: IUserDashboardListResponse) => response.data,
      providesTags: ['DashboardPage'],
    }),

    /** GET /api/user/dashboard-pages/search?name=<text> */
    searchDashboardPages: builder.query<IUserDashboard[], IDashboardPageSearchParams>({
      query: ({ name }) => ({
        url: `/api/user/dashboard-pages/search`,
        params: name ? { name } : undefined,
      }),
      transformResponse: (response: IUserDashboardListResponse) => response.data,
      // Provide the same tag as getDashboardPages so that when a page is
      // created (or deleted) every cached search result is re-fetched —
      // otherwise a search typed earlier would keep returning a stale list
      // that doesn't include the newly added page.
      providesTags: ['DashboardPage'],
    }),

    /** POST /api/user/dashboard-pages — create a page by name */
    createDashboardPage: builder.mutation<IUserDashboard, ICreateDashboardPageInput>({
      query: (body) => ({
        url: '/api/user/dashboard-pages',
        method: 'POST',
        body,
      }),
      transformResponse: (response: IUserDashboardResponse) => response.data,
      invalidatesTags: ['DashboardPage'],
    }),

    /** PUT /api/user/dashboard-pages/:id — update name / description */
    updateDashboardPage: builder.mutation<
      IUserDashboard,
      IUpdateDashboardPageInput & { id: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/user/dashboard-pages/${id}`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: IUserDashboardResponse) => response.data,
      invalidatesTags: ['DashboardPage'],
    }),

    /** DELETE /api/user/dashboard-pages/:id */
    deleteDashboardPage: builder.mutation<void, { id: string }>({
      query: ({ id }) => ({
        url: `/api/user/dashboard-pages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['DashboardPage'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDashboardPagesQuery,
  useSearchDashboardPagesQuery,
  useCreateDashboardPageMutation,
  useUpdateDashboardPageMutation,
  useDeleteDashboardPageMutation,
} = userDashboardApi;
