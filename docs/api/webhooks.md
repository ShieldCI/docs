---
title: Webhooks & Integrations
description: Manage a project's webhooks and read its GitHub, GitLab and ticket integration status via the ShieldCI REST API v1
icon: webhook
outline: [2, 2]
tags: api,v1,webhooks,integrations,slack,discord
---

# Webhooks & Integrations

Manage the webhooks that notify Slack, Discord or your own endpoint when a project's analysis completes, fails or drops in score, and read which integrations a project and its team have connected.

All endpoints require a valid Sanctum token. See [Authentication](/api/authentication) for ability details.

::: warning A webhook URL is never returned
Slack and Discord put the endpoint's secret token in the webhook URL, so the API treats the URL as write-only. Every response, including the one to the request that set it, carries only its scheme and host, as `url_host` (for example `https://hooks.slack.com`). Keep the full URL somewhere safe if you need it again; to change it, send a new one.
:::

Managing webhooks needs a team role of **owner**, **admin** or **member**, and the team owner's plan must include webhooks. Read-only members can list and read them. A webhook is always addressed under its own project: naming it under another project, even one of the same team, is a `404`.

---

## The webhook object

```json
{
  "id": 41,
  "name": "Deploy alerts",
  "provider": "slack",
  "url_host": "https://hooks.slack.com",
  "events": ["report.completed", "score.dropped"],
  "settings": {
    "severity_threshold": "high",
    "environments": ["production"],
    "mentions": ["@oncall"]
  },
  "active": true,
  "last_triggered_at": "2026-05-12T09:00:05+00:00",
  "last_error": null,
  "created_at": "2026-05-01T10:00:00+00:00",
  "updated_at": "2026-05-12T09:00:05+00:00"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Webhook ID - use in webhook URLs |
| `name` | string | Display name |
| `provider` | string | `slack`, `discord` or `custom` |
| `url_host` | string | The webhook URL's scheme and host only; the rest is never returned |
| `events` | array | Events that trigger it: `report.completed`, `report.failed`, `score.dropped` |
| `settings.severity_threshold` | string | A severity level saved with the webhook: `all`, `medium`, `high` or `critical`. Deliveries do not filter on it yet |
| `settings.environments` | array\|string | Environments it fires for; when it is not set, the webhook fires for every environment |
| `settings.mentions` | array | Mentions added to the message, when set |
| `active` | boolean | Whether it fires |
| `last_triggered_at` | string\|null | ISO 8601 timestamp of the last delivery |
| `last_error` | string\|null | Error of the last failed delivery, with the URL cut down to its host; null after a success or once the URL is changed |
| `created_at`, `updated_at` | string\|null | ISO 8601 timestamps |

---

## List Webhooks

<Badge type="info" text="GET" /> `/api/v1/projects/{project}/webhooks`

Requires ability: **read**

Returns the project's webhooks, newest first, as `data`.

```bash
curl "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/webhooks" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Accept: application/json"
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found |

---

## Create Webhook

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/webhooks`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Plan: includes webhooks

### Request

| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer shieldci_{token}` | Yes |
| `Idempotency-Key` | A unique key for this operation - see [Idempotent Requests](/api/#idempotent-requests) | No |
| `Content-Type` | `application/json` | Yes |

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Display name (max 255 characters) |
| `provider` | string | Yes | `slack`, `discord` or `custom` |
| `url` | string | Yes | The endpoint's URL; must use HTTPS and a public host |
| `events` | array | Yes | At least one of `report.completed`, `report.failed`, `score.dropped` |
| `settings.severity_threshold` | string | No | `all` (default), `medium`, `high` or `critical`; saved and returned, but deliveries do not filter on it yet |
| `settings.environments` | array\|string | No | Environments to fire for: a list of names (default: `production`, `staging`, `development`, `local`, `testing`), or `"all"` or `"canonical_only"` |
| `settings.mentions` | array | No | Mentions to add to the message (each max 100 characters) |

```bash
curl -X POST "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/webhooks" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "Deploy alerts", "provider": "slack", "url": "https://hooks.slack.com/services/...", "events": ["report.completed"]}'
```

### Response

HTTP `201 Created`

```json
{
  "webhook": { "id": 41, "name": "Deploy alerts", "provider": "slack", "url_host": "https://hooks.slack.com" },
  "message": "Webhook created successfully."
}
```

(`webhook` abbreviated; it is a [webhook object](#the-webhook-object).)

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user's role cannot manage webhooks, the project is [archived](/api/projects#archive-project), or the team owner's plan does not include webhooks |
| `404` | Project not found |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | A field is invalid (for example a URL that is not HTTPS or not public), or the `Idempotency-Key` was already used for a different request |

---

## Get Webhook

<Badge type="info" text="GET" /> `/api/v1/projects/{project}/webhooks/{webhook}`

Requires ability: **read**

Returns one [webhook object](#the-webhook-object) as `data`.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found, or the webhook does not exist or belongs to another project |

---

## Update Webhook

<Badge type="warning" text="PUT" /> `/api/v1/projects/{project}/webhooks/{webhook}`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Plan: includes webhooks

Changes the fields you send; the others keep their values. Send `name`, `url`, `events` or `settings`, as in [Create Webhook](#create-webhook), or `active` (boolean) to turn the webhook on or off. A `url` left out, `null` or empty keeps the stored URL. `settings` replaces the stored settings as a whole, so send every setting you want to keep: a webhook whose settings have no `environments` fires for every environment. The provider cannot be changed.

```bash
curl -X PUT "https://shieldci.com/api/v1/projects/550e8400-e29b-41d4-a716-446655440000/webhooks/41" \
  -H "Authorization: Bearer shieldci_{token}" \
  -H "Content-Type: application/json" \
  -d '{"events": ["report.completed", "score.dropped"]}'
```

Returns the updated [webhook object](#the-webhook-object) as `data`.

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `write` ability, no active subscription, the user is not a member of the project's team or their role cannot manage webhooks, the project is archived, or the team owner's plan does not include webhooks |
| `404` | Project not found, or the webhook does not exist or belongs to another project |
| `422` | A field is invalid |

---

## Toggle Webhook

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/webhooks/{webhook}/toggle`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Plan: includes webhooks

Turns the webhook off when it is on and on when it is off. Send `{"active": true}` or `{"active": false}` to set it to that state instead, which is safe to retry. Accepts an `Idempotency-Key` header.

Returns the updated [webhook object](#the-webhook-object) as `data`.

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | As for [Update Webhook](#update-webhook) |
| `404` | Project not found, or the webhook does not exist or belongs to another project |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | `active` is not a boolean, or the `Idempotency-Key` was already used for a different request |

---

## Test Webhook

<Badge type="tip" text="POST" /> `/api/v1/projects/{project}/webhooks/{webhook}/test`

Requires ability: **write** · Team role: **owner**, **admin** or **member** · Plan: includes webhooks

Sends the webhook a test `report.completed` delivery now, using the project's latest report (or a sample one when it has none), and reports whether the endpoint accepted it. A webhook that is turned off is not tested. Accepts an `Idempotency-Key` header.

### Response

```json
{
  "message": "Test webhook sent successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `400` | The `Idempotency-Key` header is malformed |
| `401` | Missing or invalid token |
| `403` | As for [Update Webhook](#update-webhook) |
| `404` | Project not found, or the webhook does not exist or belongs to another project |
| `409` | `webhook_inactive`: the webhook is turned off, so nothing was sent - [turn it on](#toggle-webhook) first |
| `409` | A request with the same `Idempotency-Key` is still running - retry after `Retry-After` seconds |
| `422` | `webhook_test_failed`: the endpoint refused or could not be reached; `message` says why, with the URL cut down to its host |
| `422` | The `Idempotency-Key` was already used for a different request |

---

## Delete Webhook

<Badge type="danger" text="DELETE" /> `/api/v1/projects/{project}/webhooks/{webhook}`

Requires ability: **admin** · Team role: **owner**, **admin** or **member**

Deletes the webhook. Its URL is cut down to its scheme and host as it is deleted, so the secret is not kept. A webhook can be deleted even when the team's plan no longer includes webhooks or the project is archived.

### Response

```json
{
  "message": "Webhook deleted successfully."
}
```

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `admin` ability, no active subscription, or the user is not a member of the project's team or their role cannot manage webhooks |
| `404` | Project not found, or the webhook does not exist or belongs to another project |

---

## Get Project Integrations

<Badge type="info" text="GET" /> `/api/v1/projects/{project}/integrations`

Requires ability: **read**

Returns whether the project is linked to a GitHub repository and a GitLab project. Any member of the team can read it. Connecting needs the dashboard; nothing secret, such as a GitLab access token, is returned. The project's ticket tracker is in its [settings](/api/projects#get-project).

```json
{
  "data": {
    "github": {
      "plan_allows": true,
      "linked": true,
      "repository": "acme/app",
      "installation_account": "acme"
    },
    "gitlab": {
      "plan_allows": true,
      "connected": false,
      "project_path": null,
      "base_url": null
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `github.plan_allows`, `gitlab.plan_allows` | boolean | Whether the team owner's plan includes the integration |
| `github.linked` | boolean | Whether a GitHub repository is linked to the project |
| `github.repository` | string\|null | The linked repository, `owner/name` |
| `github.installation_account` | string\|null | The GitHub account or organization the ShieldCI GitHub App is installed on |
| `gitlab.connected` | boolean | Whether a GitLab project is connected |
| `gitlab.project_path` | string\|null | The GitLab project path |
| `gitlab.base_url` | string\|null | The GitLab instance URL, without any username or password written into it |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not a member of the project's team |
| `404` | Project not found |

---

## Get Team Integrations

<Badge type="info" text="GET" /> `/api/v1/teams/{team}/integrations`

Requires ability: **read** · Team role: **owner** or **admin**

Returns the team's ticket integrations (Jira, Linear, GitHub Issues and others) and its GitHub App installations. Credentials are never returned.

```json
{
  "data": {
    "ticket_integrations": {
      "plan_allows": true,
      "connections": [
        {
          "provider": "jira",
          "label": "Acme Jira",
          "base_url": "https://acme.atlassian.net",
          "verified": true,
          "verified_at": "2026-05-01T10:00:00+00:00",
          "enabled": true,
          "created_at": "2026-05-01T09:58:00+00:00"
        }
      ]
    },
    "github": {
      "plan_allows": true,
      "installations": [
        { "account": "acme", "account_type": "Organization", "active": true }
      ]
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `ticket_integrations.plan_allows`, `github.plan_allows` | boolean | Whether the team owner's plan includes the integration |
| `connections[].provider` | string | The ticket provider |
| `connections[].label` | string\|null | The connection's display name |
| `connections[].base_url` | string\|null | The provider instance URL, where it has one, without any username or password written into it |
| `connections[].verified` | boolean | Whether the credentials were checked successfully |
| `connections[].verified_at` | string\|null | ISO 8601 timestamp of that check |
| `connections[].enabled` | boolean | Whether ShieldCI currently offers this provider; tickets are not created for one it does not |
| `installations[].account` | string | The GitHub account or organization the App is installed on |
| `installations[].account_type` | string | `User` or `Organization` |
| `installations[].active` | boolean | `false` while the installation is suspended on GitHub |

### Errors

| Status | Condition |
|--------|-----------|
| `401` | Missing or invalid token |
| `403` | Token lacks `read` ability, no active subscription, or the user is not an owner or admin of the team |
| `404` | Team not found |

---

## Related

- [Projects](/api/projects) - Manage projects and their settings
- [Teams](/api/teams) - Manage teams and members
- [Errors](/api/errors) - Full error reference
