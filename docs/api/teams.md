---
title: Teams
description: Create, update, and manage ShieldCI teams and their members programmatically via the REST API v1 for enterprise and multi-project setups
icon: users
outline: [2, 2]
tags: api,v1,teams
---

# Teams

Manage teams that group projects and users together. Every ShieldCI account has a **personal team** created on signup. Business and Enterprise plans can create additional shared teams with multiple members.

All endpoints require a valid Sanctum token. See [Authentication](/api/authentication) for ability details.

---

## List Teams

<Badge type="info" text="GET" /> `/api/v1/teams`

Requires ability: **read**

Returns all teams the authenticated user belongs to, including their personal team.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

```bash
curl https://shieldci.com/api/v1/teams \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": 1,
      "name": "Jane's Team",
      "personal_team": true,
      "owner_id": 5,
      "member_count": 1,
      "project_count": 2,
      "created_at": "2026-01-05T12:00:00+00:00"
    },
    {
      "id": 3,
      "name": "Acme Corp",
      "personal_team": false,
      "owner_id": 5,
      "member_count": 4,
      "project_count": 7,
      "created_at": "2026-02-10T09:00:00+00:00"
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Team ID - use in all team URLs |
| `name` | string | Team display name |
| `personal_team` | boolean | `true` if this is the user's automatically-created personal team |
| `owner_id` | integer\|null | User ID of the team owner |
| `member_count` | integer | Total number of team members |
| `project_count` | integer | Number of active projects in this team; [archived](/api/projects#archive-project) projects are not counted |
| `created_at` | string\|null | ISO 8601 creation timestamp |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability or no active subscription |

---

## Create Team

<Badge type="tip" text="POST" /> `/api/v1/teams`

Requires ability: **write**

Creates a new shared team. The authenticated user becomes the team owner. Creating shared teams requires a **Business or Enterprise** plan.

Creating a team does not change your [current team](/api/projects#list-projects), the one the dashboard shows. To work with the new team through the API, pass its `id` as `team_id` when you [list](/api/projects#list-projects) or [create](/api/projects#create-project) projects.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Team name (max 255 characters) |

```bash
curl -X POST https://shieldci.com/api/v1/teams \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme Corp"}'
```

### Response

HTTP `201 Created`

```json
{
  "team": {
    "id": 3,
    "name": "Acme Corp",
    "personal_team": false,
    "owner_id": 5,
    "member_count": 1,
    "project_count": 0,
    "created_at": "2026-05-13T10:00:00+00:00"
  },
  "message": "Team created successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Plan does not allow creating shared teams |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | Validation failed - `name` missing or exceeds 255 characters |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Get Team

<Badge type="info" text="GET" /> `/api/v1/teams/{team}`

Requires ability: **read**

Returns the team's details. List its members with [List Members](#list-members).

::: warning Members are no longer included
Until [ShieldCI release v1.13.0](https://shieldci.com/changelog) this response also carried every member in a `members` array. That array was removed, so a large team's response stays small: use [List Members](#list-members), which returns them a page at a time.
:::

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID (from `data[].id` in the list response) |

```bash
curl "https://shieldci.com/api/v1/teams/3" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

The response carries an `ETag` header. Send it back in `If-Match` on the next update to make the update only if nothing changed meanwhile - see [Conditional Updates](/api/#conditional-updates).

```json
{
  "team": {
    "id": 3,
    "name": "Acme Corp",
    "personal_team": false,
    "owner_id": 5,
    "member_count": 2,
    "project_count": 5,
    "created_at": "2026-02-10T09:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the team |
| `404` | Team not found |

---

## List Members

<Badge type="info" text="GET" /> `/api/v1/teams/{team}/members`

Requires ability: **read**

Returns the team's members, 50 per page, in the order they joined. Any member of the team can list them.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |

| Query parameter | Type | Description |
|-----------------|------|-------------|
| `page` | integer | Page number (default 1) |

```bash
curl "https://shieldci.com/api/v1/teams/3/members?page=1" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": 5,
      "name": "Jane Smith",
      "email": "jane@example.com",
      "avatar_url": null,
      "role": "owner",
      "joined_at": "2026-02-10T09:00:00+00:00"
    },
    {
      "id": 8,
      "name": "Bob Jones",
      "email": "bob@example.com",
      "avatar_url": "https://gravatar.com/...",
      "role": "member",
      "joined_at": "2026-03-01T11:00:00+00:00"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 50, "total": 2 }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | User ID - use in member management URLs |
| `name` | string | Display name |
| `email` | string | Email address |
| `avatar_url` | string\|null | Avatar URL |
| `role` | string\|null | Team role: `owner`, `admin`, `member`, or `readonly` |
| `joined_at` | string\|null | ISO 8601 timestamp when the user joined the team |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the team |
| `404` | Team not found |

---

## Update Team

<Badge type="warning" text="PUT" /> `/api/v1/teams/{team}`

Requires ability: **write**

Renames a team.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `If-Match` | The `ETag` from your last read - see [Conditional Updates](/api/#conditional-updates) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | New team name (max 255 characters) |

```bash
curl -X PUT "https://shieldci.com/api/v1/teams/3" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme Corp Ltd"}'
```

### Response

The response carries the resource's new `ETag` header.

Returns the updated team in the same shape as the `team` object in [Get Team](#get-team).

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks permission to update this team |
| `404` | Team not found |
| `412` | `If-Match` does not match the current `ETag`; nothing was saved |
| `422` | Validation failed |

---

## Delete Team

<Badge type="danger" text="DELETE" /> `/api/v1/teams/{team}`

Requires ability: **admin**

Permanently deletes a team. Cannot delete your personal team.

If the team you delete is your current team, your current team becomes your personal team. Deleting any other team leaves your current team as it is.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |

```bash
curl -X DELETE "https://shieldci.com/api/v1/teams/3" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Team deleted successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, the user lacks permission to delete this team, or the team is a personal team |
| `404` | Team not found |

---

## Invite Member

<Badge type="tip" text="POST" /> `/api/v1/teams/{team}/members`

Requires ability: **admin**

Sends a team invitation email to the specified address. The invitation must be accepted by the recipient. An address that already has a pending invitation is refused; send that one again with [Resend Invitation](#resend-invitation). An expired invitation is replaced by the new one.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | Email address to invite (max 255 characters) |
| `role` | string | Yes | Role to assign: `admin`, `member`, or `readonly` - cannot be `owner` |

```bash
curl -X POST "https://shieldci.com/api/v1/teams/3/members" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"email": "new@example.com", "role": "member"}'
```

### Response

HTTP `201 Created`

```json
{
  "message": "Invitation sent to new@example.com."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability or user lacks permission to invite members |
| `404` | Team not found |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | Email is already an active team member or has a pending invitation, role is `owner`, or email is invalid |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Update Member Role

<Badge type="warning" text="PUT" /> `/api/v1/teams/{team}/members/{user}`

Requires ability: **admin**

Changes the role of an existing team member.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Content-Type` | `application/json` | Yes |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |
| `user` | integer | User ID of the member to update (from `members[].id` in Get Team) |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `role` | string | Yes | New role: `admin`, `member`, or `readonly` - cannot be `owner` |

```bash
curl -X PUT "https://shieldci.com/api/v1/teams/3/members/8" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"role": "admin"}'
```

### Response

```json
{
  "message": "Member role updated to Admin."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Target user is the team owner; or you are trying to change your own role |
| `404` | User is not a member of this team |
| `422` | Role is invalid or set to `owner` |

---

## Remove Member

<Badge type="danger" text="DELETE" /> `/api/v1/teams/{team}/members/{user}`

Requires ability: **admin**

Removes a member from the team. Cannot remove the team owner or yourself: leave with [Leave Team](#leave-team), and an owner must [Transfer Ownership](#transfer-ownership) first.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |
| `user` | integer | User ID of the member to remove |

```bash
curl -X DELETE "https://shieldci.com/api/v1/teams/3/members/8" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Member removed from team."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Target is the team owner; or you are trying to remove yourself |
| `404` | User is not a member of this team |

---

## List Invitations

<Badge type="info" text="GET" /> `/api/v1/teams/{team}/invitations`

Requires ability: **read**

Returns the team's pending invitations, 50 per page, oldest first. Expired invitations are left out. Any member of the team can list them. The link emailed to the invitee is never returned.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |

| Query parameter | Type | Description |
|-----------------|------|-------------|
| `page` | integer | Page number (default 1) |

```bash
curl "https://shieldci.com/api/v1/teams/3/invitations?page=1" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": 12,
      "email": "new@example.com",
      "role": "member",
      "invited_by": { "id": 5, "name": "Jane Smith" },
      "expires_at": "2026-03-08T11:00:00+00:00",
      "created_at": "2026-03-01T11:00:00+00:00"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 50, "total": 1 }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Invitation ID - use in the revoke and resend URLs |
| `email` | string | Invited address |
| `role` | string | Role the invitee gets on accepting: `admin`, `member`, or `readonly` |
| `invited_by` | object\|null | Who sent it (`id`, `name`); null if that account was deleted |
| `expires_at` | string | ISO 8601 timestamp after which the invitation can no longer be accepted (7 days after it was sent or resent) |
| `created_at` | string\|null | ISO 8601 timestamp when it was first sent |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the team |
| `404` | Team not found |

---

## Revoke Invitation

<Badge type="danger" text="DELETE" /> `/api/v1/teams/{team}/invitations/{invitation}`

Requires ability: **admin** · Team role: **owner** or **admin**

Revokes an invitation, so its link no longer works.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |
| `invitation` | integer | Invitation ID (from [List Invitations](#list-invitations)) |

```bash
curl -X DELETE "https://shieldci.com/api/v1/teams/3/invitations/12" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Invitation revoked."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, the user is not an owner or admin of the team, the team is a personal team, or the team is at its plan's member limit |
| `404` | Team not found; `not_found`: the invitation does not exist or belongs to another team |

---

## Resend Invitation

<Badge type="tip" text="POST" /> `/api/v1/teams/{team}/invitations/{invitation}/resend`

Requires ability: **admin** · Team role: **owner** or **admin**

Emails the invitation again and extends it to expire 7 days from now. The link stays the same. An expired invitation can be resent too.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |
| `invitation` | integer | Invitation ID (from [List Invitations](#list-invitations)) |

```bash
curl -X POST "https://shieldci.com/api/v1/teams/3/invitations/12/resend" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Invitation resent to new@example.com.",
  "invitation": {
    "id": 12,
    "email": "new@example.com",
    "role": "member",
    "invited_by": { "id": 5, "name": "Jane Smith" },
    "expires_at": "2026-03-15T09:30:00+00:00",
    "created_at": "2026-03-01T11:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, the user is not an owner or admin of the team, the team is a personal team, or the team is at its plan's member limit |
| `404` | Team not found; `not_found`: the invitation does not exist or belongs to another team |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Leave Team

<Badge type="tip" text="POST" /> `/api/v1/teams/{team}/leave`

Requires ability: **write**

Removes you from the team. If it was the team the dashboard shows you, it switches to your personal team. The owner must [transfer ownership](#transfer-ownership) before leaving, and nobody can leave their personal team.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

```bash
curl -X POST "https://shieldci.com/api/v1/teams/3/leave" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "You have left the team."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability or no active subscription; `owner_cannot_leave`: you own the team; `cannot_leave_personal_team`: it is your personal team |
| `404` | Team not found; `member_not_found`: you are not a member of the team |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Transfer Ownership

<Badge type="tip" text="POST" /> `/api/v1/teams/{team}/transfer/{user}`

Requires ability: **admin** · Team role: **owner**

Makes another member the team's owner. You stay on the team as an admin. The team's plan follows its owner, so the new owner needs a subscription of their own that covers the team's members, active projects and stored reports.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

| Parameter | Type | Description |
|-----------|------|-------------|
| `team` | integer | Team ID |
| `user` | integer | User ID of the member who becomes owner (from [List Members](#list-members)) |

```bash
curl -X POST "https://shieldci.com/api/v1/teams/3/transfer/8" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Ownership transferred to Bob Jones.",
  "team": {
    "id": 3,
    "name": "Acme Corp",
    "personal_team": false,
    "owner_id": 8,
    "member_count": 2,
    "project_count": 5,
    "created_at": "2026-02-10T09:00:00+00:00"
  }
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, no active subscription, you are not the owner, or it is a personal team (`forbidden`) |
| `403` | `new_owner_subscription_required`: the new owner has no subscription of their own |
| `403` | `new_owner_member_limit_exceeded`: the new owner's plan does not cover the team's members |
| `403` | `new_owner_project_limit_exceeded`: the new owner's plan does not cover the team's active projects - archive some or have them upgrade |
| `403` | `new_owner_retention_shorter`: the new owner's plan keeps reports for less time, so some of the team's reports would be deleted |
| `404` | Team or user not found; `member_not_found`: the user is not a member of the team |
| `409` | `already_owner`: you named yourself; or a request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

Each refusal's `message` says what to do, and names no plan.

---

## Team Roles

| Role | Value | Permissions |
|------|-------|-------------|
| Owner | `owner` | Full access including billing and team deletion. Assigned at team creation; passed on only with [Transfer Ownership](#transfer-ownership). |
| Admin | `admin` | Can manage projects and team members |
| Member | `member` | Can create and edit projects |
| Read Only | `readonly` | Can only view projects and reports |

---

## Related

- [Projects](/api/projects) - Manage projects within a team
- [Authentication](/api/authentication) - How to create and use API tokens
- [Errors](/api/errors) - Full error reference
