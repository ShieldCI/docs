---
title: Errors
description: Standard error response format, HTTP status codes, and machine-readable error codes returned by the ShieldCI REST API v1 for error handling
icon: triangle-alert
outline: [2, 2]
tags: api,v1,errors,http-status
---

# Errors

The ShieldCI API uses conventional HTTP response codes and a consistent JSON error envelope.

## Error Format

All non-2xx responses return a JSON body with at least three fields:

```json
{
  "error": "ErrorType",
  "code": "machine_readable_code",
  "message": "A human-readable description of what went wrong."
}
```

| Field | Description |
|-------|-------------|
| `error` | A short human-readable label for the kind of error, such as `Forbidden` or `Not Found`. |
| `code` | A stable, machine-readable identifier in `snake_case`. Branch on this field: it tells apart errors that share an HTTP status (several different refusals return `403`). See [Error Codes](#error-codes). |
| `message` | A human-readable description. Its wording may change; don't match on it. |

Validation errors (HTTP `422`) add an `errors` object with per-field messages. The `message` field is the first validation failure, followed by a count of any others (for example `(and 2 more errors)`):

```json
{
  "error": "Validation Failed",
  "code": "validation_failed",
  "message": "A project name is required.",
  "errors": {
    "name": ["A project name is required."]
  }
}
```

## Error Codes

Codes are stable: a code is never renamed or removed, though new codes may be added. Treat an unknown code by its HTTP status.

| Code | Status | Meaning |
|------|--------|---------|
| `invalid_idempotency_key` | `400` | The `Idempotency-Key` header is malformed - see [Idempotent Requests](/api/#idempotent-requests) |
| `unauthenticated` | `401` | No token, an invalid token, or a revoked token |
| `email_not_verified` | `403` | The account behind the token has not verified its email address |
| `subscription_required` | `403` | The account has no active subscription |
| `insufficient_ability` | `403` | The token lacks the ability the endpoint requires |
| `forbidden` | `403` | You may not perform this action on this resource: you are not a member of its team, your team role does not allow it, the project is [archived](/api/projects#archive-project), or (when creating a project) the team's plan does not cover it |
| `project_limit_reached` | `403` | Creating a project would exceed the team's [project limit](/api/projects#project-limit-reached) |
| `unarchive_limit_reached` | `403` | Unarchiving the project would exceed the team's project limit |
| `project_archived` | `403` | The project was archived while the update was being saved, so nothing was changed |
| `settings_permission_required` | `403` | Changing project settings needs the team owner or admin role |
| `password_required` | `403` | The account has no password, so it can't be deleted through the API |
| `token_limit_reached` | `403` | You already have the maximum number of personal access tokens |
| `cannot_change_owner_role` | `403` | The team owner's role can't be changed; transfer ownership first |
| `cannot_change_own_role` | `403` | You can't change your own role |
| `cannot_remove_owner` | `403` | The team owner can't be removed |
| `cannot_remove_self` | `403` | You can't remove yourself through the member endpoint |
| `cannot_leave_personal_team` | `403` | You can't leave your personal team |
| `owner_cannot_leave` | `403` | The team owner can't leave; transfer ownership first |
| `new_owner_subscription_required` | `403` | The member you're transferring ownership to has no subscription of their own |
| `new_owner_member_limit_exceeded` | `403` | The new owner's plan doesn't cover the team's members |
| `new_owner_retention_shorter` | `403` | The new owner's plan keeps reports for less time, so some of the team's reports would be deleted |
| `new_owner_project_limit_exceeded` | `403` | The new owner's plan doesn't cover the team's active projects |
| `not_found` | `404` | The resource does not exist, or is another user's token or notification, or another team's invitation |
| `member_not_found` | `404` | The user is not a member of the team |
| `method_not_allowed` | `405` | The endpoint does not support this HTTP method |
| `export_in_progress` | `409` | A data export is already being prepared |
| `already_owner` | `409` | You tried to transfer a team's ownership to yourself |
| `idempotency_request_in_progress` | `409` | A request with the same `Idempotency-Key` is still running |
| `precondition_failed` | `412` | `If-Match` does not match the resource's current `ETag` - see [Conditional Updates](/api/#conditional-updates) |
| `validation_failed` | `422` | One or more fields failed validation; see `errors` |
| `idempotency_key_reused` | `422` | The `Idempotency-Key` was already used for a different request |
| `rate_limited` | `429` | You exceeded your plan's rate limit |
| `server_error` | `500` | An unexpected server-side failure |

Other statuses use a code named after the status, such as `bad_request` (`400`), `conflict` (`409`), `payload_too_large` (`413`), `unsupported_media_type` (`415`) or `service_unavailable` (`503`), and `http_error` for any status without one.

## HTTP Status Codes

| Status | Meaning | When it occurs |
|--------|---------|----------------|
| `200` | OK | Request succeeded; response contains requested data |
| `201` | Created | Resource created successfully |
| `202` | Accepted | Request accepted for async processing (e.g., data export) |
| `400` | Bad Request | The `Idempotency-Key` header is malformed - see [Idempotent Requests](/api/#idempotent-requests) |
| `401` | Unauthenticated | No token, invalid token, or revoked token |
| `403` | Forbidden | Valid token but insufficient ability, unverified email address, no active subscription, not a member of the resource's team, a team role that does not allow the action, an [archived](/api/projects#archive-project) project, or the team's [project limit](/api/projects#project-limit-reached) |
| `404` | Not Found | Resource does not exist, is another user's token or notification, or (on team member endpoints) the user is not a member of the team |
| `409` | Conflict | Operation conflicts with current state (e.g., duplicate export), or a request with the same `Idempotency-Key` is still running |
| `412` | Precondition Failed | The `If-Match` header does not match the resource's current `ETag` - see [Conditional Updates](/api/#conditional-updates) |
| `422` | Unprocessable Entity | Validation failed (the `errors` object has field-level details), or an `Idempotency-Key` was reused for a different request |
| `405` | Method Not Allowed | HTTP verb not supported for this endpoint |
| `429` | Too Many Requests | Rate limit exceeded; see `Retry-After` header |
| `500` | Server Error | Unexpected server-side failure |

## Common Errors

### 401 - Unauthenticated

```json
{
  "error": "Unauthenticated",
  "code": "unauthenticated",
  "message": "Unauthenticated."
}
```

Returned when no token is present, the token is malformed, or the token has been revoked. Check that you are including `Authorization: Bearer shieldci_{your_token}` in the request.

### 403 - Insufficient Ability

```json
{
  "error": "Forbidden",
  "code": "insufficient_ability",
  "message": "This token does not have the required '{ability}' ability."
}
```

The token is valid but lacks the ability required by the endpoint. [Create a new token](/api/tokens) with the appropriate ability, or use an existing `admin` token which satisfies all ability checks.

### 403 - Subscription Required

```json
{
  "error": "Subscription Required",
  "code": "subscription_required",
  "message": "An active subscription is required to access the API."
}
```

The authenticated user has no active ShieldCI subscription. REST API access is available on all paid plans.

### 403 - Email Not Verified

```json
{
  "error": "Email Not Verified",
  "code": "email_not_verified",
  "message": "Verify your email address to use the API."
}
```

The account behind the token has not verified its email address yet.

### 403 - Action Not Allowed

```json
{
  "error": "Forbidden",
  "code": "forbidden",
  "message": "This action is unauthorized."
}
```

The user cannot perform this action on this resource: they are not a member of the team the resource belongs to, their team role does not allow it, the project is [archived](/api/projects#archive-project) and so read-only, or (when creating a project) the team has no subscription coverage. Other refusals use the same `Forbidden` error with a code and message of their own: the team's [project limit](/api/projects#project-limit-reached) (`project_limit_reached`, `unarchive_limit_reached`), a member changing project settings (`settings_permission_required`), and a project archived while its [settings were being saved](/api/projects#update-project) (`project_archived`). See [Error Codes](#error-codes) for the full list.

### 404 - Not Found

```json
{
  "error": "Not Found",
  "code": "not_found",
  "message": "The requested resource was not found."
}
```

The resource does not exist or has been deleted. Another user's API token or notification also returns 404, as does a team member endpoint called for a user who is not on that team. A project, report or team that exists but that you cannot access returns [403](#_403-action-not-allowed) instead.

### 400 - Invalid Idempotency Key

```json
{
  "error": "Invalid Idempotency Key",
  "code": "invalid_idempotency_key",
  "message": "The Idempotency-Key header must be 1 to 255 visible ASCII characters."
}
```

The `Idempotency-Key` header is empty, too long, or contains spaces or non-ASCII characters. See [Idempotent Requests](/api/#idempotent-requests).

### 409 - Idempotency Key In Use

```json
{
  "error": "Conflict",
  "code": "idempotency_request_in_progress",
  "message": "A request with this Idempotency-Key is still being processed. Retry once it has finished."
}
```

The first request sent with this `Idempotency-Key` has not finished yet. Wait for the number of seconds in the `Retry-After` header, then retry. You will get that request's response.

### 412 - Precondition Failed

```json
{
  "error": "Precondition Failed",
  "code": "precondition_failed",
  "message": "The resource was changed since you read it. Fetch it again and retry with its new ETag."
}
```

The `If-Match` header named a version of the resource that is no longer current, so the update was not made. See [Conditional Updates](/api/#conditional-updates).

### 422 - Idempotency Key Reused

```json
{
  "error": "Idempotency Key Reused",
  "code": "idempotency_key_reused",
  "message": "This Idempotency-Key was already used for a different request. Use a new key for a new request."
}
```

The key was already used, within the last 24 hours, for a request with a different method, path, query string or body. Use a new key.

### 422 - Validation Failed

```json
{
  "error": "Validation Failed",
  "code": "validation_failed",
  "message": "A project name is required.",
  "errors": {
    "name": ["A project name is required."]
  }
}
```

One or more request fields failed validation. Inspect the `errors` object: each key is a field name, and the value is an array of error messages for that field.

### 429 - Too Many Requests

```json
{
  "error": "Too Many Requests",
  "code": "rate_limited",
  "message": "Too Many Attempts.",
  "retry_after": 60
}
```

You have exceeded your plan's rate limit. The `Retry-After` response header contains the number of seconds to wait; the `retry_after` field in the JSON body mirrors this value for clients that cannot easily inspect headers. See [Rate Limits](/api/rate-limits) for per-plan allowances.

### 500 - Server Error

```json
{
  "error": "Server Error",
  "code": "server_error",
  "message": "Server Error"
}
```

An unexpected failure on our side. The response carries no detail about the cause. Retry later; if it persists, contact support.

## Related

- [Authentication](/api/authentication) - How to obtain and use API tokens
- [Rate Limits](/api/rate-limits) - Per-plan request limits and retry guidance
