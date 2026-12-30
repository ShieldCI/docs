---
title: Issues
description: List, read, suppress, assign, comment on and ticket ShieldCI issues via the REST API v1
icon: bug
outline: [2, 2]
tags: api,v1,issues,suppression,assignment,comments,tickets
---

# Issues

An issue is a finding that ShieldCI's analyzers report for a project. The same finding keeps the same **fingerprint** (a 64-character hex string) in every report it appears in, so you act on an issue by its fingerprint: suppress it, assign it, comment on it, or send it to your issue tracker. Report details also give each issue's `fingerprint` - see [Get Report](/api/reports#get-report).

All endpoints require a valid Sanctum token. See [Authentication](/api/authentication) for ability details. Once your access and the request body have been checked, the endpoints that act on an issue answer `404` (`not_found`, "Issue not found.") for a fingerprint the project has never reported; the comment edit and delete endpoints answer `404` ("Comment not found.") for a comment that is not on the issue. A fingerprint that is not 64 lowercase hex characters is not found either.

Changes are refused with `403` on an [archived](/api/projects#archive-project) project, except deleting a comment.

---

## List Issues

<Badge type="info" text="GET" /> `/api/v1/projects/{project}/issues`

Requires ability: **read**

Returns the issues of the project's latest report, active and suppressed, most severe first, 50 per page. Each issue carries its suppression and assignment. The report they come from is returned as `report`, or `null` with an empty list when the project has no reports yet, or none for the `environment` given.

### Request

| Query parameter | Type | Description |
|-----------------|------|-------------|
| `environment` | string | List the latest report for this environment instead of the project's latest report |
| `severity` | string | `critical`, `high`, `medium`, `low` or `info` |
| `status` | string | `active` (not suppressed), `suppressed`, or `assigned` (an open or in-progress assignment) |
| `analyzer` | string | Only this analyzer's issues, by `analyzer_id` |
| `fingerprint` | string | Only the issue with this fingerprint |
| `page` | integer | Page number (default 1) |

The `links` of a filtered list keep the filters.

```bash
curl "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/issues?status=active&severity=high" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "fingerprint": "3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea",
      "analyzer_id": "sql-injection",
      "analyzer_name": "SQL Injection Analyzer",
      "category": "security",
      "message": "Raw query built from request input",
      "severity": "high",
      "file_path": "app/Http/Controllers/SearchController.php",
      "line_number": 42,
      "recommendation": "Use parameter bindings.",
      "first_seen_at": "2026-05-01T09:00:00+00:00",
      "suppressed": false,
      "suppression_type": null,
      "suppression_description": null,
      "suppression": null,
      "assignment": {
        "status": "in_progress",
        "notes": null,
        "due_date": "2026-05-20",
        "is_overdue": false,
        "assigned_to": { "id": 8, "name": "Bob Jones" },
        "assigned_by": { "id": 5, "name": "Jane Smith" },
        "ticket": null,
        "created_at": "2026-05-12T10:00:00+00:00",
        "updated_at": "2026-05-12T11:00:00+00:00"
      }
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 50, "total": 1 },
  "report": { "uuid": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "score": 87, "analyzed_at": "2026-05-12T09:00:00+00:00" }
}
```

(`report` is a report summary, abbreviated here - see [List Reports](/api/reports#list-reports).)

| Field | Type | Description |
|-------|------|-------------|
| `fingerprint` | string | The issue's ID in every issue URL |
| `severity` | string | `critical`, `high`, `medium`, `low` or `info` |
| `file_path`, `line_number` | string\|null, integer\|null | Where the issue was found |
| `suppressed` | boolean | Whether the issue is suppressed in this report, by ShieldCI or in your code or configuration |
| `suppression_type` | string\|null | How it was suppressed when `suppressed` is true, for example `platform` for a suppression set here |
| `suppression` | object\|null | The issue's [suppression](#suppress-issue) set on the platform: `reason`, `notes`, `expires_at`, `suppressed_by`, `created_at` |
| `assignment` | object\|null | The issue's [assignment](#assign-issue): `status`, `notes`, `due_date`, `is_overdue`, `assigned_to`, `assigned_by`, `ticket` (`provider`, `id`, `url`, or null), timestamps |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found |
| `422` | A filter is invalid |

---

## Get Issue

<Badge type="info" text="GET" /> `/api/v1/projects/{project}/issues/{fingerprint}`

Requires ability: **read**

Returns the issue as of its latest occurrence in any of the project's reports, with its suppression, assignment, comments and history. It has every field of a [listed issue](#list-issues) plus:

| Field | Type | Description |
|-------|------|-------------|
| `docs_url` | string\|null | The analyzer's documentation page |
| `code_snippet` | object\|null | The code around the issue as the analyzer sent it, for example `{"code": "..."}`; its fields vary by analyzer |
| `metadata` | object\|null | Extra details the analyzer sent |
| `latest_report` | object\|null | The report of the latest occurrence: `uuid`, `score`, `environment`, `analyzed_at` |
| `comments` | array | The issue's comments, oldest first, each with `uuid`, `body` (Markdown), `user` (`id`, `name`), `edited_at` and `created_at` |
| `history` | array | Up to 100 events, newest first, each with `type`, `occurred_at`, `actor` (`id`, `name`, or null) and a `payload` |

History event types are `occurrence` (the issue appeared in a report: `report_uuid`, `score`, `environment`, `triggered_by`, `is_first`, `is_latest`), `comment` (`uuid`, `body`, `edited_at`), `assigned`, `reassigned`, `status_changed`, `due_date_changed`, `assignment_updated` (another change, such as its notes; the payload is empty), `ticket_created`, `ticket_unlinked`, `suppressed` and `suppression_updated`. `payload` is always an object. The history covers the issue's current assignment and suppression: removing either removes its events too.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found, or the project has no issue with this fingerprint |

---

## Suppress Issue

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/issues/{fingerprint}/suppression`

Requires ability: **write** · Team role: **owner** or **admin**

Suppresses the issue in every report of the project, and in reports to come, or updates the suppression it already has. An open or in-progress assignment is marked suppressed. Accepts an `Idempotency-Key` header.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `reason` | string | Yes | `false_positive`, `accepted_risk` or `wont_fix` |
| `notes` | string | No | Up to 1,000 characters |
| `expires_at` | date | No | When the suppression ends; must be after today |

```bash
curl -X POST "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/issues/3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea/suppression" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"reason": "false_positive", "notes": "Test fixture only"}'
```

### Response

```json
{
  "message": "Issue suppressed.",
  "suppression": {
    "reason": "false_positive",
    "notes": "Test fixture only",
    "expires_at": null,
    "suppressed_by": { "id": 5, "name": "Jane Smith" },
    "created_at": "2026-05-12T10:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user is not an owner or admin of the project's team, or the project is archived |
| `404` | Project not found, or the project has no issue with this fingerprint |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | A field is invalid, or the `Idempotency-Key` was already used for a different request |

---

## Unsuppress Issue

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}/issues/{fingerprint}/suppression`

Requires ability: **write** · Team role: **owner** or **admin**

Lifts the issue's suppression, so it is active again in every report; a suppressed assignment is reopened. Lifting a suppression the issue does not have succeeds and changes nothing. Suppressions made in your code or configuration are not affected.

### Response

```json
{
  "message": "Issue suppression removed."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | As for [Suppress Issue](#suppress-issue) |
| `404` | Project not found, or the project has no issue with this fingerprint |

---

## Assign Issue

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/issues/{fingerprint}/assignment`

Requires ability: **write** · Team role: **owner**, **admin** or **member**

Assigns the issue to a member of the project's team, or reassigns its assignment, keeping its status. Reassigning replaces `notes` and `due_date`, so leaving them out clears them; use [Update Assignment](#update-assignment) to change one field. The assignee is notified unless they assigned themselves. Accepts an `Idempotency-Key` header.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `assigned_to_user_id` | integer | No | The member to assign; defaults to you |
| `notes` | string | No | Up to 1,000 characters |
| `due_date` | date | No | Today or later |

### Response

```json
{
  "message": "Issue assigned.",
  "assignment": {
    "status": "open",
    "notes": null,
    "due_date": null,
    "is_overdue": false,
    "assigned_to": { "id": 8, "name": "Bob Jones" },
    "assigned_by": { "id": 5, "name": "Jane Smith" },
    "ticket": null,
    "created_at": "2026-05-12T10:00:00+00:00",
    "updated_at": "2026-05-12T10:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user's role cannot assign issues, or the project is archived |
| `404` | Project not found, or the project has no issue with this fingerprint |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | A field is invalid, the assignee is not a member of the project's team, or the `Idempotency-Key` was already used for a different request |

---

## Update Assignment

<Badge type="warning" text="PUT" /> `/api/v1/projects/{project}/issues/{fingerprint}/assignment`

Requires ability: **write** · Team role: **owner**, **admin** or **member**

Changes the assignment's fields you send: `status` (`open`, `in_progress` or `resolved`), `notes`, `due_date` or `assigned_to_user_id`. A new assignee is notified, unless they assigned themselves. Returns the updated `assignment` as in [Assign Issue](#assign-issue).

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | As for [Assign Issue](#assign-issue) |
| `404` | Project not found, the project has no issue with this fingerprint, or the issue is not assigned |
| `422` | A field is invalid, or the assignee is not a member of the project's team |

---

## Unassign Issue

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}/issues/{fingerprint}/assignment`

Requires ability: **write** · Team role: **owner**, **admin** or **member**

Removes the issue's assignment. Removing one the issue does not have succeeds and changes nothing.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | As for [Assign Issue](#assign-issue) |
| `404` | Project not found, or the project has no issue with this fingerprint |

---

## Add Comment

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/issues/{fingerprint}/comments`

Requires ability: **write** · Team role: any

Posts a comment on the issue. Accepts an `Idempotency-Key` header.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `body` | string | Yes | Markdown, up to 10,000 characters |

### Response

HTTP `201 Created`

```json
{
  "comment": {
    "uuid": "0b7e2a8c-3f1d-4a6e-9c2b-5d8f1e4a7b30",
    "body": "Confirmed in staging.",
    "user": { "id": 5, "name": "Jane Smith" },
    "edited_at": null,
    "created_at": "2026-05-12T10:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user is not a member of the project's team, or the project is archived |
| `404` | Project not found, or the project has no issue with this fingerprint |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | `body` is missing or too long, or the `Idempotency-Key` was already used for a different request |

---

## Edit Comment

<Badge type="warning" text="PUT" /> `/api/v1/projects/{project}/issues/{fingerprint}/comments/{comment}`

Requires ability: **write** · Only the comment's author

Replaces the comment's `body`; `{comment}` is the comment's `uuid`. Returns the updated `comment`, with `edited_at` set.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user is not a member of the project's team or is not the comment's author, or the project is archived |
| `404` | Project not found, or the comment does not exist on this issue |
| `422` | `body` is missing or too long |

---

## Delete Comment

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}/issues/{fingerprint}/comments/{comment}`

Requires ability: **write** · The comment's author, or an owner or admin of the team

Works on an archived project too.

### Response

```json
{
  "message": "Comment deleted."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user is not a member of the project's team, or the user is neither the comment's author nor an owner or admin of the team |
| `404` | Project not found, or the comment does not exist on this issue |

---

## Create Ticket

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/issues/{fingerprint}/ticket`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Plan: includes ticket integrations

Sends the issue to the project's issue tracker (its `primary_tracker` setting - see [Projects](/api/projects#ticket-tracker)). The ticket is created in the background: the request returns `202 Accepted`, and the issue's assignment shows the ticket once it exists. The team needs a verified ticket integration. Accepts an `Idempotency-Key` header, and is limited to 60 requests an hour per user, shared with ticket creation and ticket-integration setup in the dashboard; a request replayed with the same `Idempotency-Key` counts toward the limit too.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_project_key` | string | Yes, unless the tracker is an outgoing webhook or the project has a target set | The project, team or repository in your tracker to create the ticket in; left out, the project's `ticket_target_project_key` [setting](/api/projects#ticket-tracker) is used |

### Response

HTTP `202 Accepted`

```json
{
  "message": "Ticket creation queued."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user's role cannot create tickets, the project is archived, the team owner's plan lacks ticket integrations, or the team has no verified ticket integration |
| `404` | Project not found, or the project has no issue with this fingerprint |
| `409` | `ticket_tracker_not_configured`: the project's ticket tracker is the built-in one, or a provider your team has no verified integration for (checked after the request body, so a missing `target_project_key` is a `422` first) |
| `409` | `ticket_already_linked`: the issue already has a ticket - [unlink it](#unlink-ticket) first |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | `target_project_key` is missing and the project has no target set, the project's tracker is no longer offered, or the `Idempotency-Key` was already used for a different request |
| `429` | The hourly ticket limit was reached - retry after `Retry-After` seconds |

---

## Unlink Ticket

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}/issues/{fingerprint}/ticket`

Requires ability: **write** · Team role: **owner**, **admin** or **member**

Unlinks the issue's ticket. The ticket itself is not deleted in your tracker. For an outgoing webhook there is nothing to delete, and sending the issue again posts it again.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | As for [Create Ticket](#create-ticket) |
| `404` | Project not found, the project has no issue with this fingerprint, or the issue has no linked ticket |

---

## Related

- [Reports](/api/reports) - Report details give each issue's fingerprint
- [Projects](/api/projects) - The project's ticket tracker settings
- [Errors](/api/errors) - Full error reference
