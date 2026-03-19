# NOVE Platform — Filter Reference

All four global project views (List, Tree, Gantt, Kanban) share the same `HierarchySearchFilters` component for searching and filtering. This document describes every filter, which layer applies it, and the exact API endpoint or client-side behaviour behind it.

---

## Architecture Overview

Filtering operates on two layers:

| Layer | Where it runs | What it covers |
|---|---|---|
| **Backend (server-side)** | Query params sent to the API before data arrives | `search`, `status`, `my_projects`, `favourite`, `sort_by` |
| **Client-side (post-fetch)** | `useMemo` applied to the data already in memory | `owner`, `collaborator`, `dateRange`, hierarchy text searches |

The Tree View is fully client-side (loads up to 2,000 work packages and 500 projects into memory first, then applies all filters locally). The List View is primarily server-side.

---

## 1. List View (`/projects/all`)

**Component:** `ProjectsListView.tsx`

### Server-Side Filters → `GET /api/v1/openproject/projects`

| Filter | UI element | Query param | Accepted values |
|---|---|---|---|
| Text search | Search box | `search` | Any string — matched with `ILIKE %value%` against project name and identifier |
| Status tab | Tab bar (All / Active / On Hold / Archived / etc.) | `status` | `active`, `on_hold`, `archived`, `completed`, `cancelled` — or omit for all |
| Status multiselect | Filter drawer → Status field | `status` | Same set as above; first selected value wins |
| My Projects toggle | "My Projects / All" switch | `my_projects` | `"true"` — filters to projects where current user is a member |
| Favourites | Star / Favourites filter | `favourite` | `"true"` — filters to projects the user has starred |
| Sort | Sort dropdown | `sort_by` | `name_asc`, `name_desc`, `identifier_asc`, `identifier_desc`, `created_asc`, `created_desc` *(default)*, `updated_asc`, `updated_desc` |
| Pagination | Table page controls | `limit` *(default 50)*, `offset` | Integers |

**Full example:**
```
GET /api/v1/openproject/projects
  ?search=composite
  &status=active
  &my_projects=true
  &sort_by=name_asc
  &limit=50
  &offset=0
```

---

### Status Tab Counts → `GET /api/v1/openproject/projects/status-counts`

Returns a count per status. Respects `search` and `my_projects` so the numbers always match the active filter.

| Query param | Purpose |
|---|---|
| `search` | Same search string currently in the text box |
| `my_projects` | `"true"` when My Projects toggle is on |

**Example:**
```
GET /api/v1/openproject/projects/status-counts
  ?search=composite
  &my_projects=true
```

**Response shape:**
```json
{
  "data": [
    { "status": "active",   "count": 12 },
    { "status": "archived", "count":  3 }
  ]
}
```

---

### Client-Side Filters (applied after fetch, inside `useMemo`)

| Filter | What it matches against |
|---|---|
| **Owner** (user UUID or name) | `project.assigned_to_uuid` |
| **Collaborator** (user UUID or name) | `project.members[]` array |
| **Date Range** | `project.start_date` and `project.due_date` (overlap check) |
| **Project autocomplete** (search bar) | `project.name` — client text match, also feeds the `search` backend param |

---

## 2. Tree View (`/main-table/all-open`)

**Component:** `MainTableView.tsx`

The Tree View loads everything into memory first (up to 2,000 work packages, 500 projects), then applies **all** filters client-side inside `filteredWorkPackages` and `filteredProjects` useMemos.

### Data Load Endpoints

| Data | Endpoint | Key params used on load |
|---|---|---|
| All work packages | `GET /api/v1/openproject/work-packages` | `limit=2000`, `offset=0` |
| All projects | `GET /api/v1/openproject/projects` | `limit=500`, `offset=0` |

No filter query params are sent on load — the full dataset is fetched, then filtered locally.

---

### Client-Side Filters (all applied in useMemo)

| Filter | UI element | What it matches |
|---|---|---|
| **Search by Project** | Autocomplete (Project object) | `project.name` — case-insensitive includes |
| **Search by Work Package** | Autocomplete (WorkPackageGroup object) | `workPackage.name` — case-insensitive includes |
| **Search by Task** | Autocomplete (WorkPackage object) | `task.subject` — case-insensitive includes; preserves child sub-tasks |
| **Search by Sub-Task** | Autocomplete (WorkPackage object) | `subTask.subject` — exact match via UUID |
| **Status** | Multiselect chips | `workPackage.status_name` — case-insensitive includes |
| **Priority** | Multiselect chips | `workPackage.priority_name` — case-insensitive includes |
| **Owner** | User multiselect | `workPackage.assigned_to_uuid` — exact UUID match |
| **Collaborator** | User multiselect | `workPackage.collaborators[]` — UUID includes |
| **Date Range** | Date pickers (start / end) | Overlap check against `workPackage.start_date` and `workPackage.due_date` |

All filter combinations are AND logic (every active filter must pass).

---

## 3. Gantt View (`/gantt`)

**Component:** `GanttView.tsx` → child views `ProjectWiseView.tsx` and `GanttTab.tsx`

The Gantt view has two sub-modes switchable via the **View Mode selector**:

| Mode | Child component |
|---|---|
| **Project mode** *(default)* | `ProjectWiseView` |
| **Assignee mode** | `GanttTab` |

Both sub-views receive filter values as props and apply them **client-side** after loading their own data.

---

### Data Load Endpoints (inside child views)

| Child view | Endpoint | Notes |
|---|---|---|
| `ProjectWiseView` | `GET /api/v1/openproject/projects` + per-project `GET /api/v1/openproject/projects/:uuid/work-packages` | Loads projects, then WPs per project |
| `GanttTab` | `GET /api/v1/openproject/work-packages` | Loads all WPs globally |

---

### Client-Side Filters (applied inside each child view's useMemo)

| Filter | UI element | What it matches |
|---|---|---|
| **Search by Project** | Autocomplete → extracts `project.name` string | `project.name` — case-insensitive includes |
| **Search by Work Package** | Autocomplete → extracts `workPackageGroup.name` | `wp.name` — case-insensitive includes |
| **Search by Task** | Autocomplete → extracts `task.subject` | `wp.subject` — case-insensitive includes |
| **Search by Sub-Task** | Autocomplete → extracts `subTask.subject` | `wp.subject` — case-insensitive includes |
| **Status** | Multiselect chips | `wp.status_name` — case-insensitive includes |
| **Priority** | Multiselect chips | `wp.priority_name` — case-insensitive includes |
| **Owner** | User multiselect | `wp.assigned_to_uuid` — exact UUID match |
| **Collaborator** | User multiselect | `wp.collaborators[]` — UUID includes |
| **Date Range** | Date pickers (start / end) | Overlap check against `wp.start_date` and `wp.due_date` |

Projects with zero matching work packages are hidden when any WP-level filter is active.

---

## 4. Kanban View (`/kanban`)

**Component:** `BoardsView.tsx` → child `Board.tsx`

The Kanban view has **two separate project selectors:**

| Selector | State variable | Effect |
|---|---|---|
| **HierarchySearchFilters** — "Search by Project" | `filterProject` | Client-side text match on loaded card data |
| **"Filter by Project" autocomplete** (below filter bar) | `selectedProject` | Sends `selectedProjectUuid` to `Board`, which uses it as an API-level filter — only that project's WPs are fetched |

---

### Data Load Endpoint (inside Board)

```
GET /api/v1/openproject/work-packages
  ?project_uuid=<selectedProjectUuid>   ← only when a project is selected
  &limit=500
```

When no project is selected, all work packages are loaded.

---

### Client-Side Filters (applied inside Board's useMemo)

| Filter | UI element | What it matches |
|---|---|---|
| **Search by Project** *(text match)* | Filter bar autocomplete | `project.name` — case-insensitive includes |
| **Search by Work Package** | Filter bar autocomplete | `wp.name` / `wp.subject` — case-insensitive includes |
| **Search by Task** | Filter bar autocomplete | `task.subject` — case-insensitive includes |
| **Search by Sub-Task** | Filter bar autocomplete | `subTask.subject` — case-insensitive includes |
| **Status** | Multiselect chips | `wp.status_name` — case-insensitive includes |
| **Priority** | Multiselect chips | `wp.priority_name` — case-insensitive includes |
| **Owner** | User multiselect | `wp.assigned_to_uuid` — exact UUID match |
| **Collaborator** | User multiselect | `wp.collaborators[]` — UUID includes |
| **Date Range** | Date pickers (start / end) | Overlap check against `wp.start_date` and `wp.due_date` |

---

## API Endpoint Reference (Full List)

### Projects

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/openproject/projects` | JWT required | List projects with server-side filtering and pagination |
| `GET` | `/api/v1/openproject/projects/status-counts` | JWT required | Count of projects per status (respects `search` and `my_projects`) |
| `GET` | `/api/v1/openproject/projects/:uuid` | JWT required | Single project by UUID |
| `POST` | `/api/v1/openproject/projects` | JWT required | Create a new project |
| `PUT` | `/api/v1/openproject/projects/:uuid` | JWT required | Update a project |
| `PATCH` | `/api/v1/openproject/projects/:uuid/archive` | JWT required | Archive a project |
| `DELETE` | `/api/v1/openproject/projects/:uuid` | JWT required | Delete a project (with cascade preview) |
| `POST` | `/api/v1/openproject/projects/:uuid/favourite` | JWT required | Star / unstar a project |

#### `GET /api/v1/openproject/projects` — Full param table

| Param | Type | Default | Description |
|---|---|---|---|
| `search` | string | — | ILIKE match on name and identifier |
| `status` | string | — | Exact status: `active`, `on_hold`, `archived`, `completed`, `cancelled` |
| `my_projects` | `"true"` | — | Only projects the current user is a member of |
| `favourite` | `"true"` | — | Only starred projects |
| `sort_by` | string | `created_desc` | `name_asc/desc`, `identifier_asc/desc`, `created_asc/desc`, `updated_asc/desc` |
| `limit` | integer | `50` | Page size |
| `offset` | integer | `0` | Pagination offset |

---

### Work Packages (Global)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/openproject/work-packages` | JWT required | All work packages across all projects with filtering |
| `GET` | `/api/v1/openproject/work-packages/:identifier` | JWT required | Single work package by identifier |

#### `GET /api/v1/openproject/work-packages` — Full param table

| Param | Type | Default | Description |
|---|---|---|---|
| `search` | string | — | ILIKE match on subject and description |
| `status_id` | integer | — | Filter by status ID |
| `priority_id` | integer | — | Filter by priority ID |
| `assigned_to_uuid` | string | — | Filter by assignee UUID |
| `project_uuid` | string | — | Filter to a single project |
| `work_package_group_uuid` | string | — | Filter to a single work package group |
| `sort_by` | string | `id` | `id`, `created`, `updated`, `subject`, `priority`, `status`, `due_date`, `project` |
| `sort_order` | `asc`/`desc` | `desc` | Sort direction |
| `limit` | integer | `100` | Page size |
| `offset` | integer | `0` | Pagination offset |
| `view_type` | string | — | `all_open`, `overdue`, `created_by_me`, `assigned_to_me` |
| `created_by_me` | `"true"` | — | Only WPs created by the current user |
| `assigned_to_me` | `"true"` | — | Only WPs assigned to the current user |
| `overdue` | `"true"` | — | Only WPs past their due date |
| `open_only` | `"true"` | — | Exclude closed/done statuses |

---

### Work Packages (Per Project)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/openproject/projects/:project_uuid/work-packages` | JWT required | Work packages for a specific project |
| `POST` | `/api/v1/openproject/projects/:project_uuid/work-packages` | JWT required | Create a work package inside a project |
| `PUT` | `/api/v1/openproject/work-packages/:wp_uuid` | JWT required | Update a work package |
| `DELETE` | `/api/v1/openproject/work-packages/:wp_uuid` | JWT required | Delete a work package |

#### `GET /api/v1/openproject/projects/:uuid/work-packages` — Params

| Param | Type | Default | Description |
|---|---|---|---|
| `search` | string | — | ILIKE match on subject |
| `status_id` | integer | — | Filter by status ID |
| `priority_id` | integer | — | Filter by priority ID |
| `assigned_to_uuid` | string | — | Filter by assignee UUID |
| `work_package_group_uuid` | string | — | Filter to a group |
| `sort_by` | string | `created` | `created`, `updated`, `subject`, `priority`, `status`, `due_date` |
| `sort_order` | `asc`/`desc` | `desc` | Sort direction |
| `limit` | integer | `100` | Page size |
| `offset` | integer | `0` | Pagination offset |

---

### Sub-Tasks

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/openproject/work-packages/:wp_uuid/sub-tasks` | JWT required | Sub-tasks under a task |
| `POST` | `/api/v1/openproject/tasks/:parent_task_uuid/sub-tasks` | JWT required | Create a sub-task |
| `PUT` | `/api/v1/openproject/sub-tasks/:sub_task_uuid` | JWT required | Update a sub-task |
| `DELETE` | `/api/v1/openproject/sub-tasks/:sub_task_uuid` | JWT required | Delete a sub-task |

---

## Filter Logic — Cross-View Summary

| Filter | List View | Tree View | Gantt View | Kanban View |
|---|---|---|---|---|
| Text search (project name) | ✅ Backend param `search` | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| Status | ✅ Backend param `status` | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| My Projects | ✅ Backend param `my_projects` | — | — | — |
| Favourites | ✅ Backend param `favourite` | — | — | — |
| Sort | ✅ Backend param `sort_by` | — | — | — |
| Project UUID filter | — | — | — | ✅ Backend param `project_uuid` |
| Owner | ✅ Client-side (post-fetch) | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| Collaborator | ✅ Client-side (post-fetch) | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| Date Range | ✅ Client-side (post-fetch) | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| Priority | — | ✅ Client-side | ✅ Client-side | ✅ Client-side |
| WP / Task / Sub-Task search | — | ✅ Client-side | ✅ Client-side | ✅ Client-side |

---

*All endpoints require a valid JWT passed in the `Authorization: Bearer <token>` header.*
