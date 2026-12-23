---
title: Middleware Misuse Analyzer
description: Detects business logic in middleware that should be in controllers or services for proper separation of concerns
icon: check-circle
outline: [2, 3]
tags: best-practices,middleware,separation-of-concerns,architecture
pro: true
---

# Middleware Misuse Analyzer

| Analyzer ID        | Category     | Severity   | Time To Fix  |
| -------------------| :----------: |:----------:| ------------:|
| `middleware-misuse` | 🏅 Best Practices  | Medium    | 30 minutes   |

## What This Checks

Detects business logic in middleware that violates separation of concerns. Checks for:

- **Database write operations** - instance calls (`->save()`, `->delete()`, `->update()`, `->create()`, `->destroy()`, `->insert()`, `->upsert()`, `->updateOrCreate()`, `->firstOrCreate()`, `->forceDelete()`, `->truncate()`, `->updateOrInsert()`, `->restore()`, `->saveQuietly()`, `->touch()`, `->increment()`, `->decrement()`, `->insertGetId()`, `->insertOrIgnore()`, pivot writes such as `->attach()`, `->detach()`, `->sync()` and `->toggle()`, and their `Quietly` and `OrFail` forms, in any case, including `?->`) on an Eloquent model, a `DB::` query or the authenticated user, and equivalent static calls on a model, `DB` or a class that cannot be read, and `DB::statement()`, `DB::affectingStatement()` or `DB::unprepared()` with literal `INSERT`, `UPDATE`, `DELETE`, `REPLACE`, `MERGE`, `TRUNCATE` or `UPSERT` SQL
- **Email/notification sending** - `Mail::send()`, `Mail::queue()`, `Mail::later()`, `Mail::sendNow()`, `Notification::send()`, `Notification::sendNow()`, `->notify()` and `->notifyNow()` on a model, the authenticated user or `Notification::route()`, under any alias of the facade
- **Event/job dispatching via facades** - `Event::dispatch()`, `Event::fire()`, `Bus::dispatch()`, `Bus::dispatchSync()`, `Bus::dispatchNow()`, under any alias of the facade
- **Direct Eloquent model instantiation** - `new Order()` in middleware, where the class is confirmed to be an Eloquent model: its `extends` chain reaches `Model`, `Authenticatable`, `Pivot` or `MorphPivot`, or it lives in a `Models` namespace
- **Complex conditional logic** - if-statement nesting 4+ levels deep, suggesting embedded business rules

## Why It Matters

- **Separation of Concerns:** Middleware should handle cross-cutting concerns (auth, CORS, logging), not business logic
- **Testability:** Business logic in middleware is harder to unit test than in dedicated service classes
- **Reusability:** Middleware runs on every matching request; business logic should be in controllers for precise control
- **Debugging:** When business logic is scattered across middleware, bugs are harder to trace

## How to Fix

### Quick Fix (10 minutes)

Move database writes from middleware to a queued job:

**Before (❌):**
```php
class TrackVisitMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        Visit::create([
            'user_id' => $request->user()?->id,
            'path' => $request->path(),
            'ip' => $request->ip(),
        ]);

        return $next($request);
    }
}
```

**After (✅):**
```php
// Middleware: dispatch a job instead
class TrackVisitMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        dispatch(new TrackVisitJob(
            $request->user()?->id,
            $request->path(),
            $request->ip(),
        ));

        return $response;
    }
}
```

### Proper Fix (30 minutes)

**1. Move email/notification sending to events:**

**Before (❌):**
```php
class WelcomeMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->user() && !$request->user()->welcomed) {
            // Mail::send() is flagged — sending belongs in an event listener
            Mail::send(new WelcomeEmail($request->user()));
            $request->user()->update(['welcomed' => true]);
        }
        return $next($request);
    }
}
```

**After (✅):**
```php
// Use an event listener instead
class SendWelcomeEmail
{
    public function handle(Registered $event): void
    {
        Mail::send(new WelcomeEmail($event->user));
        $event->user->update(['welcomed' => true]);
    }
}
```

**2. Move complex logic to services:**

**Before (❌):**
```php
class SubscriptionMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        if ($user) {
            if ($user->subscription) {
                if ($user->subscription->isExpired()) {
                    if ($user->subscription->isGracePeriod()) {
                        // Complex renewal logic... (4+ levels deep = flagged)
                    }
                }
            }
        }
        return $next($request);
    }
}
```

**After (✅):**
```php
// Simple guard in middleware
class EnsureActiveSubscription
{
    public function handle(Request $request, Closure $next)
    {
        if (!$request->user()?->hasActiveSubscription()) {
            return redirect()->route('subscription.expired');
        }

        return $next($request);
    }
}
```

**3. Move model creation out of the request pipeline:**

**Before (❌):**
```php
class AuditMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $entry = new AuditEntry();
        $entry->path = $request->path();
        $entry->user_id = $request->user()?->id;

        return $next($request);
    }
}
```

**After (✅):**
```php
// Middleware stays a guard; the model is built where the work belongs
class AuditMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        RecordAuditEntry::dispatch($request->path(), $request->user()?->id);

        return $response;
    }
}
```

**4. Configuration and Customization**

Customize the nesting depth threshold for your project, publish the config:
```bash
php artisan vendor:publish --tag=shieldci-config
```

Then in `config/shieldci.php`:

```php
'analyzers' => [
    'best-practices' => [
        'enabled' => true,
        
        'middleware-misuse' => [
            'max_nesting_depth' => 4, // default; increase to reduce sensitivity
        ],
    ],
],
```

## References

- [Laravel Middleware](https://laravel.com/docs/middleware)
- [Laravel Service Classes](https://laravel.com/docs/container)
- [SOLID Principles - Single Responsibility](https://en.wikipedia.org/wiki/Single-responsibility_principle)

## Related Analyzers

- [Logic in Routes](/analyzers/best-practices/logic-in-routes) - Detects business logic in route files
- [Logic in Blade](/analyzers/best-practices/logic-in-blade) - Detects business logic in templates
- [Fat Model](/analyzers/best-practices/fat-model) - Detects models with too much logic
