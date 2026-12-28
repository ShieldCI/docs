---
title: Users
description: Manage your ShieldCI user profile, data exports, and notifications via the REST API v1
icon: user
outline: [2,2]
tags: api,v1,users,profile,notifications
---

# Users

Endpoints for managing the authenticated user's profile, account, data exports, and notifications.

All endpoints require a valid Sanctum token. See [Authentication](/api/authentication) for details.

---

## Get Profile

<Badge type="info" text="GET" /> `/api/v1/user`

Requires ability: **read**

Returns the authenticated user's profile.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

```bash
curl https://shieldci.com/api/v1/user \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

The response carries an `ETag` header. Send it back in `If-Match` on the next update to make the update only if nothing changed meanwhile - see [Conditional Updates](/api/#conditional-updates).

```json
{
  "data": {
    "id": 1,
    "name": "Jane Smith",
    "email": "jane@example.com",
    "avatar_url": "https://gravatar.com/...",
    "email_verified_at": "2026-01-10T08:00:00+00:00",
    "current_team_id": 3,
    "created_at": "2026-01-05T12:00:00+00:00"
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | User ID |
| `name` | string | Display name |
| `email` | string | Email address |
| `avatar_url` | string\|null | Gravatar or uploaded avatar URL |
| `email_verified_at` | string\|null | ISO 8601 timestamp when email was verified |
| `current_team_id` | integer\|null | ID of the team currently active for this user |
| `created_at` | string\|null | ISO 8601 account creation timestamp |

---

## Update Profile

<Badge type="warning" text="PUT" /> `/api/v1/user`

Requires ability: **write**

Updates the authenticated user's display name.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `If-Match` | The `ETag` from your last read - see [Conditional Updates](/api/#conditional-updates) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Display name (max 255 characters) |

```bash
curl -X PUT https://shieldci.com/api/v1/user \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "Jane Smith"}'
```

### Response

The response carries the resource's new `ETag` header.

Returns the updated user profile in the same shape as [Get Profile](#get-profile).

### Errors

| Status | Condition |
|--------|-----------|
| `412` | `If-Match` does not match the current `ETag`; nothing was saved |
| `422` | `name` is missing or exceeds 255 characters |

---

## Delete Account

<Badge type="danger" text="DELETE" /> `/api/v1/user`

Requires ability: **admin**

Permanently deletes the authenticated user's account and all associated data. This action is irreversible.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `password` | string | Yes | Current account password (used to confirm the deletion) |

```bash
curl -X DELETE https://shieldci.com/api/v1/user \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"password": "your-password"}'
```

### Response

```json
{
  "message": "Account deleted successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `403` | The account has no password because it signed up with a sign-in provider. Set a password in your profile first (`message`: "You must set a password before deleting your account.") |
| `422` | Password is missing or incorrect |

---

## Request Data Export

<Badge type="tip" text="POST" /> `/api/v1/user/export-data`

Requires ability: **write**

Enqueues a full data export for the authenticated user. An email notification is sent when the export is ready to download. Only one export can be in progress at a time within a 24-hour window.

The response carries the new export. Poll [Get Data Export](#get-data-export) with its `id` until `downloadable` is `true`, then fetch `download_url`.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

No request body required.

```bash
curl -X POST https://shieldci.com/api/v1/user/export-data \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

HTTP `202 Accepted`

```json
{
  "message": "Data export requested. You will be notified when it is ready.",
  "export": {
    "id": 42,
    "status": "pending",
    "downloadable": false,
    "download_url": null,
    "file_size_bytes": null,
    "error": null,
    "completed_at": null,
    "expires_at": null,
    "created_at": "2026-05-13T10:00:00+00:00"
  }
}
```

`export` is a [data export object](#data-export-object).

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `409` | A data export is already in progress (within the last 24 hours). Use [List Data Exports](#list-data-exports) to find it and poll it |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## List Data Exports

<Badge type="info" text="GET" /> `/api/v1/user/data-exports`

Requires ability: **read**

Returns a paginated list of your data exports, newest first. Expired and failed exports are removed after a while; a removed export is no longer listed, and its `id` returns `404`.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

```bash
curl "https://shieldci.com/api/v1/user/data-exports?page=1" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": 42,
      "status": "completed",
      "downloadable": true,
      "download_url": "https://shieldci.com/api/v1/user/data-exports/42/download",
      "file_size_bytes": 184320,
      "error": null,
      "completed_at": "2026-05-13T10:02:11+00:00",
      "expires_at": "2026-05-15T10:02:11+00:00",
      "created_at": "2026-05-13T10:00:00+00:00"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 20, "total": 1 }
}
```

### Data export object

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Unique export ID |
| `status` | string | `pending`, `processing`, `completed` or `failed` |
| `downloadable` | boolean | `true` once the export is completed and has not expired |
| `download_url` | string\|null | The [Download Data Export](#download-data-export) URL while `downloadable` is `true`; otherwise null. It needs your API token, like every other endpoint |
| `file_size_bytes` | integer\|null | Size of the ZIP archive once completed |
| `error` | string\|null | Why the export failed; null unless `status` is `failed` |
| `completed_at` | string\|null | ISO 8601 timestamp when the export finished |
| `expires_at` | string\|null | ISO 8601 timestamp after which the archive can no longer be downloaded (48 hours after it finished) |
| `created_at` | string\|null | ISO 8601 timestamp when the export was requested |

---

## Get Data Export

<Badge type="info" text="GET" /> `/api/v1/user/data-exports/{dataExport}`

Requires ability: **read**

Returns one of your data exports. Use it to poll an export until `downloadable` is `true`.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataExport` | integer | The `id` of the export |

```bash
curl "https://shieldci.com/api/v1/user/data-exports/42" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": {
    "id": 42,
    "status": "processing",
    "downloadable": false,
    "download_url": null,
    "file_size_bytes": null,
    "error": null,
    "completed_at": null,
    "expires_at": null,
    "created_at": "2026-05-13T10:00:00+00:00"
  }
}
```

`data` is a [data export object](#data-export-object).

### Errors

| Status | Condition |
|--------|-----------|
| `404` | Export not found, removed, or belongs to another user |

---

## Download Data Export

<Badge type="info" text="GET" /> `/api/v1/user/data-exports/{dataExport}/download`

Requires ability: **read**

Downloads a completed data export as a ZIP archive (`Content-Type: application/zip`), named `shieldci-data-export-{date}.zip` after the day it finished.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended: errors come back as JSON either way, and a successful download is the archive |

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataExport` | integer | The `id` of the export |

```bash
curl -L -o shieldci-data-export.zip "https://shieldci.com/api/v1/user/data-exports/42/download" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

HTTP `200 OK` with the archive as the body. Errors are JSON, as on every other endpoint.

### Errors

| Status | Condition |
|--------|-----------|
| `404` | Export not found, removed, belongs to another user, or its archive is no longer available (code `not_found`) |
| `409` | The export is still `pending` or `processing`, or it `failed` - request a new one (code `export_not_ready`) |
| `410` | The export has expired - request a new one (code `export_expired`) |

---

## List Notifications

<Badge type="info" text="GET" /> `/api/v1/user/notifications`

Requires ability: **read**

Returns a paginated list of notifications for the authenticated user, ordered by most recent first.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

```bash
curl "https://shieldci.com/api/v1/user/notifications?page=1" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "type": "...",
      "data": {
        "type": "report.completed",
        "title": "Analysis Complete",
        "message": "my-app scored 87%: 92 passed, 5 failed, 3 warnings",
        "project_name": "my-app",
        "score": 87,
        "failed": 5,
        "warnings": 3,
        "action_url": "/projects/550e8400-e29b-41d4-a716-446655440000/reports/1234"
      },
      "read_at": null,
      "created_at": "2026-05-13T10:00:00+00:00"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 20, "total": 1 }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | string (UUID) | Unique notification ID |
| `type` | string | Internal name of the notification. Its value may change at any time; branch on `data.type` instead |
| `data` | object | Notification payload. Its fields vary by kind, but every notification has `data.type` (for example `report.completed`, `score.dropped`, `critical.issues`), `title` and `message` |
| `data.action_url` | string | Where the notification leads: usually a page of the ShieldCI dashboard (a path relative to `https://shieldci.com`, or an absolute URL), or, for a payment that needs action, the payment provider's hosted invoice page. It is meant to be opened, not parsed: it may contain IDs the API does not accept. Use the [Projects](/api/projects) and [Reports](/api/reports) endpoints for project and report UUIDs |
| `read_at` | string\|null | ISO 8601 timestamp when notification was read; null if unread |
| `created_at` | string\|null | ISO 8601 creation timestamp |

---

## Mark Notification Read

<Badge type="warning" text="PUT" /> `/api/v1/user/notifications/{notification}/read`

Requires ability: **write**

Marks a specific notification as read.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `notification` | UUID string | The `id` of the notification to mark as read |

```bash
curl -X PUT "https://shieldci.com/api/v1/user/notifications/550e8400-e29b-41d4-a716-446655440000/read" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Notification marked as read."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `404` | Notification not found or belongs to another user |

---

## Related

- [Authentication](/api/authentication) - How to create and use API tokens
- [Tokens](/api/tokens) - Manage personal access tokens
- [Errors](/api/errors) - Full error reference
