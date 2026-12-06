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

All non-2xx responses return a JSON body with at least two fields:

```json
{
  "error": "ErrorType",
  "message": "A human-readable description of what went wrong."
}
```

Validation errors (HTTP `422`) add an `errors` object with per-field messages. The `message` field reflects the first validation failure:

```json
{
  "error": "Validation Failed",
  "message": "A project name is required.",
  "errors": {
    "name": ["A project name is required."]
  }
}
```

## HTTP Status Codes

| Status | Meaning | When it occurs |
|--------|---------|----------------|
| `200` | OK | Request succeeded; response contains requested data |
| `201` | Created | Resource created successfully |
| `202` | Accepted | Request accepted for async processing (e.g., data export) |
| `401` | Unauthenticated | No token, invalid token, or revoked token |
| `403` | Forbidden | Valid token but insufficient ability, unverified email address, no active subscription, not a member of the resource's team, a team role that does not allow the action, an [archived](/api/projects#archive-project) project, or the team's [project limit](/api/projects#project-limit-reached) |
| `404` | Not Found | Resource does not exist, is another user's token or notification, or (on team member endpoints) the user is not a member of the team |
| `409` | Conflict | Operation conflicts with current state (e.g., duplicate export) |
| `422` | Unprocessable Entity | Validation failed - `errors` object contains field-level details |
| `405` | Method Not Allowed | HTTP verb not supported for this endpoint |
| `429` | Too Many Requests | Rate limit exceeded; see `Retry-After` header |
| `500` | Server Error | Unexpected server-side failure |

## Common Errors

### 401 - Unauthenticated

```json
{
  "error": "Unauthenticated",
  "message": "Authentication required."
}
```

Returned when no token is present, the token is malformed, or the token has been revoked. Check that you are including `Authorization: Bearer shieldci_{your_token}` in the request.

### 403 - Insufficient Ability

```json
{
  "error": "Forbidden",
  "message": "This token does not have the required '{ability}' ability."
}
```

The token is valid but lacks the ability required by the endpoint. [Create a new token](/api/tokens) with the appropriate ability, or use an existing `admin` token which satisfies all ability checks.

### 403 - Subscription Required

```json
{
  "error": "Subscription Required",
  "message": "An active subscription is required to access the API."
}
```

The authenticated user has no active ShieldCI subscription. REST API access is available on all paid plans.

### 403 - Email Not Verified

```json
{
  "error": "Email Not Verified",
  "message": "Verify your email address to use the API."
}
```

The account behind the token has not verified its email address yet.

### 403 - Action Not Allowed

```json
{
  "error": "Forbidden",
  "message": "This action is unauthorized."
}
```

The user cannot perform this action on this resource: they are not a member of the team the resource belongs to, their team role does not allow it, the project is [archived](/api/projects#archive-project) and so read-only, or (when creating a project) the team has no subscription coverage. Refusals at the team's [project limit](/api/projects#project-limit-reached) use the same `Forbidden` error but replace the message with how to make room. A member changing project settings, and a project archived while its [settings were being saved](/api/projects#update-project), also get their own message.

### 404 - Not Found

```json
{
  "error": "Not Found",
  "message": "The requested resource was not found."
}
```

The resource does not exist or has been deleted. Another user's API token or notification also returns 404, as does a team member endpoint called for a user who is not on that team. A project, report or team that exists but that you cannot access returns [403](#_403-action-not-allowed) instead.

### 422 - Validation Failed

```json
{
  "error": "Validation Failed",
  "message": "The name field is required.",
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
  "message": "Rate limit exceeded. Please wait before making more requests.",
  "retry_after": 60
}
```

You have exceeded your plan's rate limit. The `Retry-After` response header contains the number of seconds to wait; the `retry_after` field in the JSON body mirrors this value for clients that cannot easily inspect headers. See [Rate Limits](/api/rate-limits) for per-plan allowances.

## Related

- [Authentication](/api/authentication) - How to obtain and use API tokens
- [Rate Limits](/api/rate-limits) - Per-plan request limits and retry guidance
