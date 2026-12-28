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
  "message": "Data export requested. You will be notified when it is ready."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `409` | A data export is already in progress (within the last 24 hours) |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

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

| Query parameter | Type | Description |
|-----------------|------|-------------|
| `unread` | boolean | `true` (or `1`) lists only unread notifications; `false` (or `0`) lists them all, as leaving it out does |
| `page` | integer | Page number (default 1) |

The `links` of a filtered list keep the filter, so following `links.next` stays on unread notifications.

```bash
curl "https://shieldci.com/api/v1/user/notifications?unread=true&page=1" \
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

### Errors

| Status | Condition |
|--------|-----------|
| `422` | `unread` is not one of `true`, `false`, `1`, `0` (an empty value is rejected too) |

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

## Mark All Notifications Read

<Badge type="tip" text="POST" /> `/api/v1/user/notifications/read-all`

Requires ability: **write**

Marks every unread notification of the authenticated user as read. Notifications already read keep their `read_at`.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

No request body required.

```bash
curl -X POST https://shieldci.com/api/v1/user/notifications/read-all \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "All notifications marked as read.",
  "marked": 3
}
```

| Field | Type | Description |
|-------|------|-------------|
| `marked` | integer | How many unread notifications were marked as read; `0` when there were none |

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Delete Notification

<Badge type="danger" text="DELETE" /> `/api/v1/user/notifications/{notification}`

Requires ability: **write**

Deletes a notification of the authenticated user. It cannot be restored.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `notification` | UUID string | The `id` of the notification to delete |

```bash
curl -X DELETE "https://shieldci.com/api/v1/user/notifications/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Notification deleted."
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
