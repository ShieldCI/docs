---
title: Octane Configuration Analyzer
description: Validates Laravel Octane configuration for long-running server reliability including memory management and state isolation
icon: shield
outline: [2, 3]
tags: reliability,octane,performance,configuration,server
pro: true
---

# Octane Configuration Analyzer

| Analyzer ID     |     Category      | Severity | Time To Fix  |
|-----------------|:-----------------:|:--------:| ------------:|
| `octane-config` |   ✅ Reliability  | Critical | 15 minutes   |

## What This Checks

Validates Laravel Octane 2.x configuration for safe long-running server operation. Checks:

- `server` driver is one of the valid Octane 2.x drivers: `roadrunner`, `swoole`, `frankenphp`
- `max_execution_time`, when set, is a positive number of seconds within a sane bound
- `garbage` (memory threshold, in MB), when a `CollectGarbage` or `ReleaseFreedMemory` listener is wired, is non-zero and within a sane bound
- Service-provider singletons that capture per-request services (`Application`, `Request`, `Auth\Guard`, `Session`, `Authenticatable`) and therefore leak stale state across Octane requests

The analyzer reads `config/octane.php` via AST, so it is comment-safe and correctly resolves `env()`-wrapped values.

## Why It Matters

- **State leakage:** Singletons that capture per-request services (Request, Auth Guard, Session) persist across requests, leaking user data between sessions.
- **Memory growth:** With `garbage` at 0, a wired garbage listener never frees memory, so a leaking worker grows until the server OOMs.
- **Runaway requests:** `max_execution_time = 0` (or `null`, `false` or a negative value) means a single slow request can block a worker forever.
- **Wrong driver:** `openswoole` was dropped in Octane 2.x. A config that still references it will fail to boot.

## How to Fix

### Quick Fix (15 minutes)

To change a limit, publish `config/octane.php`:

```bash
php artisan vendor:publish --tag=octane-config
```

Then set sane values in `config/octane.php`:

```php
'server'             => env('OCTANE_SERVER', 'roadrunner'),
'max_execution_time' => 30,  // seconds; 0 disables (not recommended)
'garbage'            => 50,  // MB; read by the CollectGarbage / ReleaseFreedMemory listeners
```

### Proper Fix (15 minutes)

For stale-capture singletons, replace singleton bindings that inject per-request services (`Application`, `Request`, `Auth\Guard`, `Session`, `Authenticatable`) with `scoped()` bindings or inject the dependency at call time instead.

**Before (❌):**
```php
$this->app->singleton('cart', function (Application $app) {
    return new CartService($app->make(Request::class));
});
```

**After (✅):**
```php
// scoped() resets automatically between Octane requests
$this->app->scoped('cart', function ($app) {
    return new CartService();
});
```

Use `$this->app->bind()` when you need a fresh instance on every resolution, or pass the per-request service as a method argument rather than capturing it in the singleton factory.

## ShieldCI Configuration

To configure both thresholds, , publish the config:

```bash
php artisan vendor:publish --tag=shieldci-config
```

Then in `config/shieldci.php`:

```php
'analyzers' => [
    'reliability' => [
        'enabled' => true,
        
        'octane-config' => [
            // Warn when max_execution_time exceeds this (Octane default is 30 s)
            'max_execution_time_threshold' => 60,

            // Warn when garbage >= this many MB (Octane default is 50)
            'garbage_threshold_mb' => 256,
        ],
    ],
],
```

## References

- [Laravel Octane Documentation](https://laravel.com/docs/octane)
- [Laravel Octane - Dependency Injection](https://laravel.com/docs/octane#dependency-injection-and-octane)
- [Laravel Octane config source (2.x)](https://github.com/laravel/octane/blob/2.x/config/octane.php)

## Related Analyzers

- [Vapor Configuration](/analyzers/reliability/vapor-config) - Validates serverless deployment config
- [Horizon Reliability Analyzer](/analyzers/reliability/horizon-reliability) - Validates Horizon runtime health and configuration
- [Queue Timeout Configuration Analyzer](/analyzers/reliability/queue-timeout-configuration) - Validates queue driver and timeout configuration
