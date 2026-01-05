# API Reference

Clonear provides a REST API for all operations. All endpoints are under `/api/`.

## Table of Contents

- [Authentication](#authentication)
- [Issues](#issues)
- [Projects](#projects)
- [Cycles](#cycles)
- [Teams](#teams)
- [Users](#users)
- [Labels](#labels)
- [Comments](#comments)
- [Initiatives](#initiatives)
- [Milestones](#milestones)
- [Dashboards](#dashboards)
- [Insights](#insights)
- [Asks](#asks)
- [GitHub Integration](#github-integration)

---

## Authentication

Authentication is handled by NextAuth.js with GitHub OAuth.

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/[...nextauth]` | NextAuth.js handler |

---

## Issues

### List Issues

```http
GET /api/issues
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `status` | string | Filter by status (comma-separated) |
| `priority` | string | Filter by priority |
| `assigneeId` | string | Filter by assignee |
| `projectId` | string | Filter by project |
| `cycleId` | string | Filter by cycle |
| `labelId` | string | Filter by label |
| `parentId` | string | Filter by parent issue |
| `search` | string | Search in title/description |

**Response:**

```json
[
  {
    "id": "issue-1",
    "identifier": "ENG-1",
    "title": "Implement feature",
    "description": "Description here",
    "status": "in_progress",
    "priority": "high",
    "assignee": { "id": "user-1", "name": "Alex", "avatar": "..." },
    "project": { "id": "proj-1", "name": "Web App", "color": "#6366f1" },
    "cycle": { "id": "cycle-1", "name": "Sprint 1" },
    "labels": [{ "id": "label-1", "name": "Bug", "color": "#ef4444" }],
    "createdAt": "2024-01-15T10:00:00Z",
    "updatedAt": "2024-01-15T12:00:00Z"
  }
]
```

### Create Issue

```http
POST /api/issues
```

**Request Body:**

```json
{
  "title": "New issue title",
  "description": "Issue description",
  "status": "todo",
  "priority": "medium",
  "teamId": "team-1",
  "assigneeId": "user-1",
  "projectId": "proj-1",
  "cycleId": "cycle-1",
  "labelIds": ["label-1", "label-2"],
  "parentId": "issue-parent"
}
```

**Response:** Created issue object with `201` status.

### Get Issue

```http
GET /api/issues/[id]
```

**Response:** Full issue object with relations.

### Update Issue

```http
PATCH /api/issues/[id]
```

**Request Body:** Partial issue fields to update.

**Response:** Updated issue object.

### Delete Issue

```http
DELETE /api/issues/[id]
```

**Response:** `{ "success": true }`

### Issue Relations

```http
GET /api/issues/[id]/relations
POST /api/issues/[id]/relations
DELETE /api/issues/[id]/relations
```

**Relation Types:** `blocks`, `blocked_by`, `relates_to`, `duplicates`

**POST Request Body:**

```json
{
  "relatedIssueId": "issue-2",
  "type": "blocks"
}
```

---

## Projects

### List Projects

```http
GET /api/projects
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `initiativeId` | string | Filter by initiative |
| `status` | string | Filter by status |

### Create Project

```http
POST /api/projects
```

**Request Body:**

```json
{
  "name": "Project Name",
  "description": "Description",
  "color": "#6366f1",
  "status": "planned",
  "teamId": "team-1",
  "initiativeId": "init-1",
  "leadId": "user-1",
  "startDate": "2024-01-01",
  "targetDate": "2024-03-31"
}
```

### Get/Update/Delete Project

```http
GET /api/projects/[id]
PATCH /api/projects/[id]
DELETE /api/projects/[id]
```

### Project Documents

```http
GET /api/projects/[id]/documents
POST /api/projects/[id]/documents
GET /api/projects/[id]/documents/[docId]
PATCH /api/projects/[id]/documents/[docId]
DELETE /api/projects/[id]/documents/[docId]
```

**Document Object:**

```json
{
  "id": "doc-1",
  "title": "Design Doc",
  "content": "<p>Document content...</p>",
  "createdBy": { "id": "user-1", "name": "Alex" },
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T12:00:00Z"
}
```

---

## Cycles

### List Cycles

```http
GET /api/cycles
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `status` | string | Filter by status: upcoming, active, completed |

### Create Cycle

```http
POST /api/cycles
```

**Request Body:**

```json
{
  "name": "Sprint 1",
  "description": "First sprint",
  "teamId": "team-1",
  "startDate": "2024-01-15",
  "endDate": "2024-01-29"
}
```

### Get/Update/Delete Cycle

```http
GET /api/cycles/[id]
PATCH /api/cycles/[id]
DELETE /api/cycles/[id]
```

---

## Teams

### List Teams

```http
GET /api/teams
```

### Create Team

```http
POST /api/teams
```

**Request Body:**

```json
{
  "name": "Engineering",
  "key": "ENG",
  "color": "#6366f1"
}
```

### Get/Update/Delete Team

```http
GET /api/teams/[id]
PATCH /api/teams/[id]
DELETE /api/teams/[id]
```

### Team Members

```http
GET /api/teams/[id]/members
POST /api/teams/[id]/members
DELETE /api/teams/[id]/members/[userId]
```

**POST Request Body:**

```json
{
  "userId": "user-1",
  "role": "member"
}
```

---

## Users

### List Users

```http
GET /api/users
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team membership |

### Get/Update User

```http
GET /api/users/[id]
PATCH /api/users/[id]
```

---

## Labels

### List Labels

```http
GET /api/labels
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |

### Create Label

```http
POST /api/labels
```

**Request Body:**

```json
{
  "name": "Bug",
  "color": "#ef4444",
  "teamId": "team-1"
}
```

### Get/Update/Delete Label

```http
GET /api/labels/[id]
PATCH /api/labels/[id]
DELETE /api/labels/[id]
```

---

## Comments

### Get Comments for Issue

```http
GET /api/comments/[issueId]
```

**Response:**

```json
[
  {
    "id": "comment-1",
    "body": "Comment text",
    "user_name": "Alex",
    "user_avatar": "...",
    "reply_count": 2,
    "created_at": "2024-01-15T10:00:00Z"
  }
]
```

### Create Comment

```http
POST /api/comments/[issueId]
```

**Request Body:**

```json
{
  "body": "Comment text",
  "parentId": "comment-parent" // optional, for replies
}
```

---

## Initiatives

### List Initiatives

```http
GET /api/initiatives
```

### Create Initiative

```http
POST /api/initiatives
```

**Request Body:**

```json
{
  "name": "Q1 Goals",
  "description": "Strategic goals for Q1",
  "color": "#6366f1",
  "ownerId": "user-1"
}
```

### Get/Update/Delete Initiative

```http
GET /api/initiatives/[id]
PATCH /api/initiatives/[id]
DELETE /api/initiatives/[id]
```

---

## Milestones

### List Milestones

```http
GET /api/milestones
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `projectId` | string | Filter by project |

### Create Milestone

```http
POST /api/milestones
```

**Request Body:**

```json
{
  "projectId": "proj-1",
  "name": "Beta Release",
  "description": "Public beta",
  "targetDate": "2024-02-15"
}
```

### Get/Update/Delete Milestone

```http
GET /api/milestones/[id]
PATCH /api/milestones/[id]
DELETE /api/milestones/[id]
```

---

## Dashboards

### List Dashboards

```http
GET /api/dashboards
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `ownerId` | string | Filter by owner |
| `isShared` | boolean | Filter shared dashboards |

### Create Dashboard

```http
POST /api/dashboards
```

**Request Body:**

```json
{
  "name": "Team Metrics",
  "description": "Team performance dashboard",
  "teamId": "team-1",
  "isShared": true
}
```

### Get/Update/Delete Dashboard

```http
GET /api/dashboards/[id]
PATCH /api/dashboards/[id]
DELETE /api/dashboards/[id]
```

### Dashboard Widgets

```http
GET /api/dashboards/[id]/widgets
POST /api/dashboards/[id]/widgets
PATCH /api/dashboards/[id]/widgets/[widgetId]
DELETE /api/dashboards/[id]/widgets/[widgetId]
```

**Widget Object:**

```json
{
  "type": "chart",
  "chartType": "bar",
  "metric": "issue_count",
  "title": "Issues by Status",
  "filters": { "team_id": "team-1" },
  "groupBy": "status",
  "timeRange": "30d",
  "positionX": 0,
  "positionY": 0,
  "width": 6,
  "height": 4
}
```

---

## Insights

### Aggregate Metrics

```http
GET /api/insights/metrics
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `projectId` | string | Filter by project |
| `startDate` | string | Start date |
| `endDate` | string | End date |
| `metric` | string | Metric type |

**Response:**

```json
{
  "issue_count": 150,
  "completed_count": 45,
  "avg_cycle_time": 3.5,
  "avg_lead_time": 7.2
}
```

### Time Series Data

```http
GET /api/insights/time-series
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `metric` | string | Metric: issue_count, cycle_time, etc. |
| `groupBy` | string | Grouping: day, week, month |
| `startDate` | string | Start date |
| `endDate` | string | End date |

**Response:**

```json
[
  { "date": "2024-01-01", "value": 15 },
  { "date": "2024-01-08", "value": 22 },
  { "date": "2024-01-15", "value": 18 }
]
```

### Distribution Data

```http
GET /api/insights/distribution
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `metric` | string | Metric to aggregate |
| `groupBy` | string | Group by: status, priority, assignee, project, label |

**Response:**

```json
[
  { "name": "In Progress", "value": 25, "color": "#6366f1" },
  { "name": "Done", "value": 45, "color": "#22c55e" },
  { "name": "Backlog", "value": 30, "color": "#94a3b8" }
]
```

### Export Data

```http
GET /api/insights/export
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `format` | string | Export format: csv |
| `startDate` | string | Start date |
| `endDate` | string | End date |

**Response:** CSV file download.

---

## Asks

### List Asks

```http
GET /api/asks
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `teamId` | string | Filter by team |
| `status` | string | Filter by status |

### Create Ask

```http
POST /api/asks
```

**Request Body:**

```json
{
  "teamId": "team-1",
  "title": "Feature request",
  "description": "Please add...",
  "requesterName": "John Doe",
  "requesterEmail": "john@example.com",
  "source": "form"
}
```

### Get/Update/Delete Ask

```http
GET /api/asks/[id]
PATCH /api/asks/[id]
DELETE /api/asks/[id]
```

### Accept Ask (Create Issue)

```http
POST /api/asks/[id]/accept
```

**Request Body:**

```json
{
  "projectId": "proj-1",
  "priority": "medium",
  "assigneeId": "user-1"
}
```

### Ask Comments

```http
GET /api/asks/[id]/comments
POST /api/asks/[id]/comments
```

### Ask Channels

```http
GET /api/asks/channels
POST /api/asks/channels
GET /api/asks/channels/[id]
PATCH /api/asks/channels/[id]
DELETE /api/asks/channels/[id]
```

---

## GitHub Integration

### Connected Repositories

```http
GET /api/github/repos
POST /api/github/repos
GET /api/github/repos/[id]
DELETE /api/github/repos/[id]
```

**POST Request Body:**

```json
{
  "teamId": "team-1",
  "repoOwner": "owner",
  "repoName": "repo"
}
```

### Issue PRs and Commits

```http
GET /api/github/issues/[id]/prs
GET /api/github/issues/[id]/commits
```

### Automations

```http
GET /api/github/automations
PATCH /api/github/automations
```

**Request Body:**

```json
{
  "teamId": "team-1",
  "autoAssignOnBranch": true,
  "autoProgressOnBranch": true,
  "autoDoneOnMerge": true
}
```

### Webhook

```http
POST /api/github/webhook
```

Receives GitHub webhook events for PR and commit linking.

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Error message description"
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 404 | Not Found |
| 500 | Server Error |
