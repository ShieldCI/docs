---
title: Projects
description: Create, read, update, archive, and delete ShieldCI projects and their API tokens via the REST API v1
icon: folder-open
outline: [2, 2]
tags: api,v1,projects
---

# Projects

Manage the projects that the ShieldCI Laravel package reports analysis results to. Each project has a unique UUID (used in all URLs) and a separate API token used by the package.

All endpoints require a valid Sanctum token. See [Authentication](/api/authentication) for ability details.

::: info Project IDs are UUIDs
The `{project}` URL parameter is always the project's **UUID** (`data.id` in list and show responses), not an integer.
:::

---

## List Projects

<Badge type="info" text="GET" /> `/api/v1/projects`

Requires ability: **read**

Returns a paginated list of the projects of one team, ordered by creation date descending: the team you name with `team_id`, or your current team without it. Your current team is the one the dashboard shows: the team `current_team_id` names in [Get Profile](/api/users#get-profile), or your personal team when `current_team_id` is `null` or names a team you no longer belong to. Each project includes its latest report summary if one exists. Archived and active projects are both listed unless you pass `archived`.

Use [List Teams](/api/teams#list-teams) to find the IDs of the teams you belong to.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Query parameter | Type | Description |
|-----------------|------|-------------|
| `page` | integer | Page number (default `1`) |
| `team_id` | integer | ID of the team whose projects to list. You must be a member of it. Omit it to list your current team's projects. |
| `archived` | boolean | `true` or `1` lists only archived projects; `false` or `0` lists only active ones. Omit it to list both. |

```bash
curl "https://shieldci.com/api/v1/projects?page=1" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "my-laravel-app",
      "description": "Production API",
      "repository_url": "https://github.com/org/repo",
      "laravel_version": "12",
      "team_id": 3,
      "archived_at": null,
      "created_at": "2026-01-10T08:00:00+00:00",
      "settings": {
        "fail_on": "high",
        "fail_threshold": 70,
        "primary_tracker": "jira",
        "ticket_target_project_key": "SEC",
        "ticket_target_project_name": "Security Backlog"
      },
      "latest_report": {
        "uuid": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        "score": 87,
        "total": 100,
        "passed": 87,
        "failed": 8,
        "warnings": 3,
        "skipped": 2,
        "errors": 0,
        "total_issues": 11,
        "issues_by_severity": {
          "critical": 0,
          "high": 1,
          "medium": 4,
          "low": 6,
          "info": 0
        },
        "laravel_version": "12",
        "package_version": "1.2.0",
        "total_execution_time": 14.8,
        "triggered_by": "ci_cd",
        "analyzed_at": "2026-05-12T09:00:00+00:00",
        "created_at": "2026-05-12T09:00:00+00:00"
      }
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": "..." },
  "meta": { "current_page": 1, "per_page": 20, "total": 5 }
}
```

**Project fields:**

| Field | Type | Description |
|-------|------|-------------|
| `id` | string (UUID) | Project UUID - use this in all project URLs |
| `name` | string | Project display name |
| `description` | string\|null | Optional description |
| `repository_url` | string\|null | Repository URL |
| `laravel_version` | string | Laravel major version (`9`–`13`) |
| `team_id` | integer | ID of the owning team |
| `archived_at` | string\|null | ISO 8601 timestamp if archived |
| `created_at` | string\|null | ISO 8601 creation timestamp |
| `settings` | object | Quality gate and ticket tracker settings, always present (see below) |
| `latest_report` | object\|null | Latest report summary; null if no reports yet |

**`settings` fields** (always all five; a project nobody has configured returns the defaults):

| Field | Type | Description |
|-------|------|-------------|
| `fail_on` | string | Severity that fails the CI check: `never`, `critical`, `high`, `medium`, `low`. Defaults to `high` |
| `fail_threshold` | integer\|null | Minimum score (0–100) required to pass; null if no minimum is set |
| `primary_tracker` | string | Where issues are sent as tickets: `internal` (the default), a ticket provider such as `jira` or `linear`, or `generic_webhook` (an Outgoing Webhook) |
| `ticket_target_project_key` | string\|null | The provider's key for the target that receives tickets; null on the `internal` and `generic_webhook` trackers |
| `ticket_target_project_name` | string\|null | The target's display name, looked up from the provider; null on the `internal` and `generic_webhook` trackers, or while the lookup has not succeeded (see [Ticket tracker](#ticket-tracker)) |

The values are the ones that take effect. All roles that can view the project see them, including members and read-only users; only owners and admins can change them.

**`latest_report` fields** (present when at least one report exists):

| Field | Type | Description |
|-------|------|-------------|
| `uuid` | string (UUID) | Report UUID - use this in [Report](/api/reports) URLs |
| `score` | integer | Overall score (0–100) |
| `total` | integer | Total number of analyzers run |
| `passed` | integer | Analyzers that passed |
| `failed` | integer | Analyzers that failed |
| `warnings` | integer | Analyzers with warnings |
| `skipped` | integer | Analyzers skipped |
| `errors` | integer | Analyzers that errored |
| `total_issues` | integer | Total number of issues found |
| `issues_by_severity` | object | Issue counts: `{critical, high, medium, low, info}` |
| `laravel_version` | string\|null | Laravel version of the analyzed project |
| `package_version` | string\|null | ShieldCI package version used |
| `total_execution_time` | float\|null | Analysis duration in seconds |
| `triggered_by` | string\|null | How the analysis was triggered: `manual`, `scheduled` or `ci_cd` |
| `analyzed_at` | string\|null | ISO 8601 timestamp when analysis ran |
| `created_at` | string\|null | ISO 8601 record creation timestamp |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or you are not a member of the team `team_id` names |
| `404` | The team `team_id` names does not exist |
| `422` | `archived` is not one of `true`, `false`, `1`, `0` (an empty value is rejected too), or `team_id` is not a positive integer |

---

## Create Project

<Badge type="tip" text="POST" /> `/api/v1/projects`

Requires ability: **write** · Team role: **owner**, **admin** or **member**

Creates a new project in the team you name with `team_id`, or in your [current team](#list-projects) without it. Returns a one-time API token for use with the ShieldCI Laravel package.

Your role is checked in the team the project is created in: you need the owner, admin or member role there, whatever your role in your current team.

The number of active projects a team can have is set by the **team owner's** plan, whoever makes the request. [Archived](#archive-project) projects do not count toward it.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Project name (max 255 characters) |
| `description` | string | No | Description (max 1,000 characters) |
| `repository_url` | string | No | Repository URL (max 500 characters) |
| `laravel_version` | string | Yes | Laravel major version - one of `9`, `10`, `11`, `12`, `13` |
| `team_id` | integer | No | ID of the team to create the project in. You must be a member of it with the owner, admin or member role. Omit it to create the project in your current team. |

```bash
curl -X POST https://shieldci.com/api/v1/projects \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-laravel-app",
    "description": "Production API",
    "repository_url": "https://github.com/org/repo",
    "laravel_version": "12"
  }'
```

### Response

HTTP `201 Created`

::: warning Save the API token immediately
`api_token` is the token your ShieldCI Laravel package uses to submit analysis results. It is shown **only once**; if lost, regenerate it via [Regenerate Token](#regenerate-token).
:::

```json
{
  "project": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "my-laravel-app",
    ...
  },
  "api_token": "Abc123...(40 characters)",
  "message": "Project created successfully. Save the API token; it will only be shown once."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, or not allowed to create projects in the team (not a member, read-only role, no team, or the team's plan does not cover it) |
| `403` | The team is at its owner's plan project limit - see [Project limit reached](#project-limit-reached) |
| `404` | The team `team_id` names does not exist |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | Validation failed - `name` missing, `laravel_version` invalid, `repository_url` not a valid URL, or `team_id` not a positive integer. A malformed `team_id` is reported on its own, before the other fields are checked. |
| `422` | The `Idempotency-Key` was already used for a different request |

#### Project limit reached

When the team already has as many active projects as its owner's plan allows, the request is refused and `message` says how to make room:

```json
{
  "error": "Forbidden",
  "code": "project_limit_reached",
  "message": "Your plan's project limit has been reached. Archive or delete a project, or upgrade your plan, to create a new one."
}
```

That wording is sent to the team owner. An admin or member is told that the team owner or an admin can archive or delete a project, or the team owner can upgrade the plan.

---

## Get Project

<Badge type="info" text="GET" /> `/api/v1/projects/{project}`

Requires ability: **read**

Returns a single project with its latest report summary.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Accept` | `application/json` | Recommended |

| Parameter | Type | Description |
|-----------|------|-------------|
| `project` | UUID string | Project UUID (from `data[].id` in the list response) |

```bash
curl "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Response

The response carries an `ETag` header. Send it back in `If-Match` on the next update to make the update only if nothing changed meanwhile - see [Conditional Updates](/api/#conditional-updates).

Returns a `data` object with the same fields as the [List Projects](#list-projects) response.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found |

---

## Update Project

<Badge type="warning" text="PUT" /> `/api/v1/projects/{project}`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Changing `settings`: **owner** or **admin**

Updates a project's name, description, repository URL, Laravel version, or settings. Only the fields you send are changed; any you leave out keep their current values, so you can send a single field. A field you send is validated as on create: `name` and `laravel_version` cannot be empty or `null`, while sending `description` or `repository_url` as `null` clears it. A request with none of these fields is accepted and changes nothing.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `If-Match` | The `ETag` from your last read - see [Conditional Updates](/api/#conditional-updates) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | No | Project name (max 255 characters) |
| `description` | string\|null | No | Description (max 1,000 characters) |
| `repository_url` | string\|null | No | Repository URL (max 500 characters) |
| `laravel_version` | string | No | Laravel major version - one of `9`, `10`, `11`, `12`, `13` |
| `settings` | object | No | Quality gate and ticket tracker settings (see below). Owner or admin only |

#### `settings` Object

Only the settings you send are changed; any you leave out keep their current values, so you can send a single setting. Unrecognised keys are ignored.

| Field | Type | Description |
|-------|------|-------------|
| `settings.fail_on` | string\|null | Severity threshold for CI failure: `never`, `critical`, `high`, `medium`, `low` |
| `settings.fail_threshold` | integer\|null | Minimum score (0–100) required to pass |
| `settings.primary_tracker` | string\|null | Where issues are sent as tickets: `internal` (or `null`), or a connected ticket provider - `jira`, `linear`, `github_issues`, `asana`, `gitlab_issues`, `clickup`, `generic_webhook`. An Outgoing Webhook (`generic_webhook`) has no targets: every ticket goes to its URL, so it takes no target key |
| `settings.ticket_target_project_key` | string\|null | The project, team, repository or list in the provider that receives the tickets (max 100 characters). Not used by `generic_webhook`: a key sent with it is ignored and stored as null |

A member's request that includes any of these fields is refused with `403`, and nothing in it is saved, including the other fields. That includes the `settings` object a GET returned, so a member updating other fields leaves `settings` out. An owner or admin can send that object back unchanged without changing how the project behaves: `ticket_target_project_name` in it is ignored, and the provider is contacted only to retry a target that has no display name. Validation runs first, so an invalid value returns `422` instead. Send `settings` as an object: `null` is rejected with `422`, while `{}` is accepted and changes nothing.

```bash
curl -X PUT "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{
    "settings": {
      "fail_on": "high",
      "fail_threshold": 80
    }
  }'
```

#### Ticket tracker

To send tickets to a provider, set `primary_tracker` and `ticket_target_project_key` together:

```json
{
  "settings": {
    "primary_tracker": "jira",
    "ticket_target_project_key": "SEC"
  }
}
```

- The team needs a verified connection to the provider. Connect it in the dashboard first: for a personal team on the project's **Integrations** page, for a shared team on the team's page.
- Changing `primary_tracker` to a provider that has targets requires `ticket_target_project_key` in the same request. Keys belong to one provider, so the previous key is never carried over.
- Changing `primary_tracker` to `generic_webhook` needs no key. The team still needs a verified Outgoing Webhook connection. A key sent with it is ignored and stored as null, and any previous target is removed.
- Sending only `ticket_target_project_key` changes the target within the current provider. On a `generic_webhook` project the key is ignored and nothing changes.
- ShieldCI looks the target up with the provider and stores the provider's form of the key along with the target's display name. The display name cannot be set through the API; a `ticket_target_project_name` you send is ignored.
- If the provider cannot answer right now (it cannot be reached, returns a server error, or rate-limits the request), or, for GitHub Issues, ShieldCI cannot authenticate as its GitHub App right now, the key is still saved as sent, without a display name. Sending the same key again later retries the lookup. That retry never fails the request: if the lookup fails again, or the target or the connection changes meanwhile, the stored target is left as it is and the rest of the request is still saved.
- If the provider refuses the lookup in a way a retry would not fix (it refuses the connection access to the target, rejects the key, or the connection's URL is refused or redirects elsewhere), the request fails with `422` and nothing in it is saved, unless the request only retries the lookup for the stored key (see above). See [Ticket tracker errors](#ticket-tracker-errors).
- Setting `primary_tracker` to `internal` or `null` removes the target. A key sent while the tracker stays `internal` is ignored.
- Sending the stored tracker and key again changes nothing, and the provider is not contacted, unless the stored target has no display name (the lookup is then retried). The stored key is the provider's form of it, which can differ from the key you sent (for example a numeric id); sending your original key again starts a new lookup.

### Response

The response carries the resource's new `ETag` header.

Returns the updated project in the same shape as [Get Project](#get-project), with `settings` showing the merged result, including the display name looked up for a changed target.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, or the user is not an owner, admin or member of the project's team |
| `403` | A member sent any of the `settings` fields (`message`: "Only team owners and admins can change project settings.") |
| `403` | The project is archived, so it is read-only. A project archived while a `settings` change was being saved is refused too, with nothing saved (`message`: "This project was archived, so it was not updated.") |
| `404` | Project not found, or deleted while a `settings` change was being saved |
| `412` | `If-Match` does not match the current `ETag`; nothing was saved |
| `422` | Validation failed - `name` empty, `laravel_version` empty or invalid, `repository_url` not a valid URL, `settings` not an object, or an invalid `settings` value |
| `422` | The ticket tracker could not be set - see [Ticket tracker errors](#ticket-tracker-errors) |

#### Ticket tracker errors

These are returned as `422` validation errors on the field shown. `{Provider}` is the provider's name, such as `Jira`, `GitHub Issues` or `Outgoing Webhook`.

| Field | Message | Cause |
|-------|---------|-------|
| `settings.ticket_target_project_key` | Please enter a target project or list for the selected tracker. | A provider tracker that has targets was set without a key, or its key was cleared. Never returned for `generic_webhook` |
| `settings.ticket_target_project_key` | Could not find a {Provider} target with key '{key}'. Verify the value and try again. | The provider reported that it has no target with that key. Some providers, such as GitHub and Jira, report it this way too when the connection cannot see the target |
| `settings.ticket_target_project_key` | {Provider} refused access to '{key}'. Check that the {Provider} connection can access it, or reconnect {Provider}, then try again. | The provider refused the lookup: the connection's credentials were rejected or lack permission for that target, or, for GitHub Issues, the ShieldCI GitHub App is uninstalled or suspended |
| `settings.ticket_target_project_key` | {Provider} rejected the target '{key}'. Verify the value and try again. | The provider returned an error for the key other than reporting that the target does not exist, for example a malformed key |
| `settings.primary_tracker` | No verified {Provider} connection found for this team. | The team has not connected the provider, or the connection is not verified |
| `settings.primary_tracker` | The {Provider} connection's URL was refused or redirected elsewhere. Check the {Provider} connection, then try again. | The connection's URL (for Jira or GitLab) points to a host that does not exist, a local or internal name, or a private or reserved address, or answered with a redirect that is not followed (to another host, port or scheme, or too many in a row) |
| `settings.primary_tracker` | The {Provider} connection was replaced while you were saving. Reload the project and try again. | The provider was disconnected and connected again while the request was being saved |
| `settings.primary_tracker` | The ticket tracker settings were changed while you were saving. Reload the project and try again. | The request sent `ticket_target_project_key` without `primary_tracker`, and someone else changed the tracker or key while it was being saved. A request that only retries the lookup for the stored key gets no error |

---

## Delete Project

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}`

Requires ability: **admin** · Team role: **owner** or **admin**

Permanently deletes a project and all its reports.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |

| Parameter | Type | Description |
|-----------|------|-------------|
| `project` | UUID string | Project UUID |

```bash
curl -X DELETE "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

```json
{
  "message": "Project deleted successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, no active subscription, or the user is not an owner or admin of the project's team |
| `404` | Project not found |

---

## Regenerate Token

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/regenerate-token`

Requires ability: **admin** · Team role: **owner**, **admin** or **member**

Generates a new API token for the project and immediately invalidates the previous one. Use this if your existing token is compromised.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

| Parameter | Type | Description |
|-----------|------|-------------|
| `project` | UUID string | Project UUID |

```bash
curl -X POST "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/regenerate-token" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

::: warning Save the new token immediately
The new `api_token` is shown **only once** and replaces the previous token immediately. Update your `.env` file in the Laravel project before making the next analysis run.
:::

```json
{
  "api_token": "Xyz789...(40 characters)",
  "message": "API token regenerated. Save the new token; it will only be shown once."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, no active subscription, or the user is not an owner, admin or member of the project's team |
| `403` | The project is archived, so it is read-only |
| `404` | Project not found |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Archive Project

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/archive`

Requires ability: **write** · Team role: **owner** or **admin**

Archives a project. An archived project:

- Rejects uploads from the ShieldCI package: its API token gets a `403` [`project_archived`](/getting-started/troubleshooting#report-upload-rejected-project-archived) response. The token is kept, so uploads resume after you unarchive.
- Is read-only: [Update Project](#update-project), [Regenerate Token](#regenerate-token) and [Delete Report](/api/reports#delete-report) return `403`.
- Keeps its reports and history, which stay readable.
- Does not count toward the team's project limit.
- Can still be [deleted](#delete-project).

Archiving a project that is already archived returns it unchanged, so retrying the request is safe.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

| Parameter | Type | Description |
|-----------|------|-------------|
| `project` | UUID string | Project UUID |

```bash
curl -X POST "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/archive" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

Returns the project in the same shape as [Get Project](#get-project), with `archived_at` set.

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, or the user is not an owner or admin of the project's team |
| `404` | Project not found |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Unarchive Project

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/unarchive`

Requires ability: **write** · Team role: **owner** or **admin**

Unarchives a project: its API token is accepted again and it can be edited. Because an active project counts toward the team's project limit, unarchiving is refused while the team is already at that limit.

Unarchiving a project that is not archived returns it unchanged.

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |

| Parameter | Type | Description |
|-----------|------|-------------|
| `project` | UUID string | Project UUID |

```bash
curl -X POST "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/unarchive" \
  -H "Authorization: Bearer shieldci_{token}"
```

### Response

Returns the project in the same shape as [Get Project](#get-project), with `archived_at` set to `null`.

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, or the user is not an owner or admin of the project's team |
| `403` | The team is at its owner's plan project limit - see [Unarchive limit reached](#unarchive-limit-reached) |
| `404` | Project not found |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | The `Idempotency-Key` was already used for a different request |

#### Unarchive limit reached

```json
{
  "error": "Forbidden",
  "code": "unarchive_limit_reached",
  "message": "Your plan's project limit has been reached. Archive or delete another project, or upgrade your plan, to unarchive this one."
}
```

That wording is sent to the team owner. An admin is told to archive or delete another project, or ask the team owner to upgrade the plan.

---

## Related

- [Reports](/api/reports) - View and delete analysis reports for a project
- [Authentication](/api/authentication) - How to create and use API tokens
- [Errors](/api/errors) - Full error reference
