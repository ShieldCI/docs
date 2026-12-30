---
title: API Reference
description: REST API v1 reference for ShieldCI - manage projects, reports, teams, and tokens programmatically
icon: plug
outline: [2, 2]
tags: api,v1,overview,rest
---

# REST API v1

The ShieldCI REST API lets you manage projects, reports, teams, and tokens programmatically. It is entirely separate from the package-facing endpoint that the ShieldCI Laravel package uses to submit analysis results.

**Base URL:** `https://shieldci.com/api/v1`

All endpoints require a valid Sanctum personal access token and an active subscription. See [Authentication](/api/authentication) for setup instructions.

---

## Endpoints

| Method | Endpoint | Ability | Description |
|--------|----------|---------|-------------|
| `GET` | `/api/v1/user` | read | Get your profile |
| `PUT` | `/api/v1/user` | write | Update your display name |
| `DELETE` | `/api/v1/user` | admin | Delete your account |
| `POST` | `/api/v1/user/export-data` | write | Request a data export |
| `GET` | `/api/v1/user/notifications` | read | List notifications |
| `PUT` | `/api/v1/user/notifications/{notification}/read` | write | Mark a notification as read |
| `GET` | `/api/v1/tokens` | read | List personal access tokens |
| `POST` | `/api/v1/tokens` | admin | Create a personal access token |
| `DELETE` | `/api/v1/tokens/{token}` | admin | Revoke a personal access token |
| `GET` | `/api/v1/projects` | read | List projects |
| `POST` | `/api/v1/projects` | write | Create a project |
| `GET` | `/api/v1/projects/{project}` | read | Get a project |
| `PUT` | `/api/v1/projects/{project}` | write | Update a project |
| `DELETE` | `/api/v1/projects/{project}` | admin | Delete a project |
| `POST` | `/api/v1/projects/{project}/regenerate-token` | admin | Regenerate a project's API token |
| `POST` | `/api/v1/projects/{project}/archive` | write | Archive a project |
| `POST` | `/api/v1/projects/{project}/unarchive` | write | Unarchive a project |
| `GET` | `/api/v1/projects/{project}/reports` | read | List reports for a project |
| `GET` | `/api/v1/reports/{report}` | read | Get a full report |
| `DELETE` | `/api/v1/reports/{report}` | admin | Delete a report |
| `GET` | `/api/v1/projects/{project}/issues` | read | List the issues of a project's latest report |
| `GET` | `/api/v1/projects/{project}/issues/{fingerprint}` | read | Get an issue with its history and comments |
| `POST` | `/api/v1/projects/{project}/issues/{fingerprint}/suppression` | write | Suppress an issue |
| `DELETE` | `/api/v1/projects/{project}/issues/{fingerprint}/suppression` | write | Unsuppress an issue |
| `POST` | `/api/v1/projects/{project}/issues/{fingerprint}/assignment` | write | Assign an issue |
| `PUT` | `/api/v1/projects/{project}/issues/{fingerprint}/assignment` | write | Update an assignment |
| `DELETE` | `/api/v1/projects/{project}/issues/{fingerprint}/assignment` | write | Unassign an issue |
| `POST` | `/api/v1/projects/{project}/issues/{fingerprint}/comments` | write | Comment on an issue |
| `PUT` | `/api/v1/projects/{project}/issues/{fingerprint}/comments/{comment}` | write | Edit a comment |
| `DELETE` | `/api/v1/projects/{project}/issues/{fingerprint}/comments/{comment}` | write | Delete a comment |
| `POST` | `/api/v1/projects/{project}/issues/{fingerprint}/ticket` | write | Send an issue to your tracker |
| `DELETE` | `/api/v1/projects/{project}/issues/{fingerprint}/ticket` | write | Unlink an issue's ticket |
| `GET` | `/api/v1/teams` | read | List teams |
| `POST` | `/api/v1/teams` | write | Create a team |
| `GET` | `/api/v1/teams/{team}` | read | Get a team and its members |
| `PUT` | `/api/v1/teams/{team}` | write | Rename a team |
| `DELETE` | `/api/v1/teams/{team}` | admin | Delete a team |
| `POST` | `/api/v1/teams/{team}/members` | admin | Invite a member |
| `PUT` | `/api/v1/teams/{team}/members/{user}` | admin | Update a member's role |
| `DELETE` | `/api/v1/teams/{team}/members/{user}` | admin | Remove a member |

---

## Getting Started

### 1. Create a token

Open the ShieldCI dashboard → **Profile → API Tokens** → **New Token**. Assign the abilities your integration needs (`read`, `write`, and/or `admin`) and save the token value; it is shown only once.

Alternatively, create one via the API if you already have a token with the `admin` ability:

```bash
curl -X POST https://shieldci.com/api/v1/tokens \
  -H "Authorization: Bearer shieldci_{existing_token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "ci-pipeline", "abilities": ["read", "write"]}'
```

### 2. Authenticate requests

Include your token in the `Authorization` header of every request:

```bash
curl https://shieldci.com/api/v1/user \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### 3. Choose the right ability

Every endpoint requires a minimum ability. Use the least-privileged token that covers your use case:

| Ability | What it covers |
|---------|---------------|
| `read` | View projects, reports, issues, teams, and notifications |
| `write` | Create and update projects, reports, and teams, and triage issues (includes `read`) |
| `admin` | Manage tokens (including project API tokens), delete resources, and team members (includes `write`) |

### 4. Identify resources

See [Resource IDs](#resource-ids) for the ID each resource uses in URLs.

### 5. Handle errors

All error responses use the same envelope:

```json
{
  "error": "ErrorType",
  "code": "machine_readable_code",
  "message": "Human-readable description."
}
```

Branch on `code`, which is stable, rather than on `message`. See [Errors](/api/errors) for the status code reference and the full list of [error codes](/api/errors#error-codes). See [Rate Limits](/api/rate-limits) for throttle details and retry guidance.

---

## Resource IDs

Each resource has one ID that the API accepts in URLs. Use the field listed here.

| Resource | ID field | Format | Used in |
|----------|----------|--------|---------|
| Project | `id` | UUID string | `{project}` |
| Report | `uuid` | UUID string | `{report}` |
| Team | `id` | integer | `{team}`, and the `team_id` of a project |
| User | `id` | integer | `{user}` in team member endpoints |
| Personal access token | `id` | integer | `{token}` |
| Notification | `id` | UUID string | `{notification}` |
| Issue | `fingerprint` | 64-character hex string | `{fingerprint}` |
| Issue comment | `uuid` | UUID string | `{comment}` |

Projects, reports and notifications use UUIDs. Teams, users and tokens keep integer IDs: those are stable and will not change format.

Report responses no longer include the integer `id` that earlier releases returned next to `uuid`; it was removed in [ShieldCI release v1.13.0](https://shieldci.com/changelog). Identify reports by `uuid`.

---

## Idempotent Requests

Every `POST` endpoint accepts an optional `Idempotency-Key` header, so a request you retry after a timeout or a dropped connection is not carried out twice. For example, retrying `POST /api/v1/projects` with the same key does not create a second project.

```bash
curl -X POST https://shieldci.com/api/v1/projects \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 3f1c9a52-7d4e-4b8a-9e21-6c0f5d2a8b17" \
  -d '{"name": "my-laravel-app", "laravel_version": "12"}'
```

- Use a new, unique key for each distinct operation; a UUID works well. The key must be 1 to 255 visible ASCII characters.
- The first successful (`2xx`) response is stored for **24 hours**. Repeating the request with the same key within that time returns the stored status and body, without running the request again, and adds the header `Idempotent-Replayed: true`. This includes one-time values such as a new project's `api_token`.
- A repeat must be the same request: the same method, path, query string and body, byte for byte. Resend exactly the bytes you sent the first time; the same JSON serialized with a different key order or whitespace counts as a different request. Sending the key with a different request is refused with `422`.
- Keys belong to your account: they are shared by all your tokens, and never collide with another account's keys.
- An error response is not stored, so after an error you can fix the request and retry it with the same key.
- While the first request with a key is still running, a repeat is refused with `409` and a `Retry-After` header. Retry after that many seconds.

Without the header, every request runs as before.

## Conditional Updates

`GET` and `PUT` responses for a [project](/api/projects#get-project), a [team](/api/teams#get-team) and your [profile](/api/users#get-profile) carry an `ETag` header. Send it back in `If-Match` on the next `PUT` to make the update only if nobody has changed the resource since you read it:

```bash
curl -X PUT https://shieldci.com/api/v1/projects/{project} \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -H 'If-Match: "5d41402abc4b2a76b9719d911017c592..."' \
  -d '{"name": "renamed-app"}'
```

- If the resource still matches, the update is made and the response carries the new `ETag`.
- If it was changed meanwhile, the update is refused with `412 Precondition Failed` and nothing is saved. Fetch the resource again and retry with its new `ETag`.
- `If-Match: *` matches any current version. A list of tags matches if any of them is current. Weak tags (`W/"..."`) never match.
- The `ETag` covers only what you can change through the API, plus a project's archived state. A new report for a project does not change its `ETag`.
- Without `If-Match`, updates work as before: the last write wins.

Endpoints that change a team member's role, mark a notification as read, update an issue's assignment or edit an issue comment do not support `If-Match`.

---

## Resources

| Resource | Description |
|----------|-------------|
| [Users](/api/users) | Manage your profile, data exports, and notifications |
| [Tokens](/api/tokens) | Create and revoke personal access tokens |
| [Projects](/api/projects) | Manage the projects your ShieldCI package reports to |
| [Reports](/api/reports) | View and delete analysis reports |
| [Issues](/api/issues) | List, suppress, assign, comment on and ticket a project's issues |
| [Teams](/api/teams) | Create teams and manage their members |

---

## Reference

- [Authentication](/api/authentication) - How to create tokens and use the `Authorization` header
- [Rate Limits](/api/rate-limits) - Request limits by plan and retry strategies
- [Errors](/api/errors) - Full HTTP status code and error format reference
