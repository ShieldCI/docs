---
title: Authentication & Authorization Analyzer
seoTopic: Missing Auth Checks
description: Detects missing authentication and authorization protection throughout your Laravel application
icon: lock
outline: [2, 3]
tags: authentication,authorization,security,middleware
---

# Authentication & Authorization Analyzer

| Analyzer ID                     | Category     | Severity | Time To Fix  |
|---------------------------------| :----------: |:--------:| ------------:|
| `authentication-authorization`  | 🛡️ Security  | Critical | 25 minutes   |

## What This Checks

Detects missing authentication and authorization protection throughout your Laravel application. Scans routes, controllers, and code for authentication vulnerabilities including unprotected routes (POST, PUT, PATCH, DELETE, and `Route::match()` or `Route::any()` routes that accept one of them), controllers with sensitive methods lacking authentication, missing authorization checks, and unsafe `Auth::user()`, `auth()->user()`, and `$request->user()` usage without null safety checks.

## Why It Matters

- **Security Risk:** CRITICAL - Unprotected routes allow unauthorized access to sensitive operations
- **Data Integrity:** Users could modify or delete data they shouldn't have access to
- **Privacy Violations:** Unprotected routes expose private user data and functionality
- **Application Crashes:** `Auth::user()`, `auth()->user()`, and `$request->user()` can return null, causing runtime errors when accessed by unauthenticated users

Authentication and authorization are the first line of defense for your application. Missing protection can lead to:
- Unauthorized data modification or deletion by anyone accessing unprotected endpoints
- User impersonation and account takeover through authentication bypass
- Data breaches exposing private user information and violating compliance regulations
- Application crashes from null pointer exceptions when accessing user properties without checks

A missing auth check on a DELETE endpoint could allow anyone to delete any user's data. Unprotected admin routes could give visitors full admin access. `Auth::user()->email` without checks crashes when accessed by guests.

## How to Fix

### Quick Fix (5 minutes)

**Scenario 1: Route Without Authentication**

```php
// BAD - Unprotected route
Route::post('/posts', [PostController::class, 'store']);
Route::delete('/posts/{id}', [PostController::class, 'destroy']);

// GOOD - Protected with auth middleware
Route::post('/posts', [PostController::class, 'store'])->middleware('auth');
Route::delete('/posts/{id}', [PostController::class, 'destroy'])->middleware('auth');
```

**Scenario 2: Multiple Routes Need Protection**

```php
// BAD - Repetitive middleware
Route::post('/posts', [PostController::class, 'store'])->middleware('auth');
Route::put('/posts/{id}', [PostController::class, 'update'])->middleware('auth');
Route::delete('/posts/{id}', [PostController::class, 'destroy'])->middleware('auth');

// GOOD - Group routes with middleware
Route::middleware(['auth'])->group(function () {
    Route::post('/posts', [PostController::class, 'store']);
    Route::put('/posts/{id}', [PostController::class, 'update']);
    Route::delete('/posts/{id}', [PostController::class, 'destroy']);
});
```

**Scenario 3: Unsafe Auth User Access**

All three patterns are flagged when used in an unprotected context:

```php
// BAD - Any of these can crash if the user is not authenticated
public function show()
{
    $name = Auth::user()->name;       // Null pointer if not logged in!
    $name = auth()->user()->name;     // Same risk
    $name = $request->user()->name;   // Same risk
    return view('profile', ['name' => $name]);
}
```

**Option 1: Protect with auth middleware (recommended)**

When the enclosing controller method is protected by auth middleware (either at the route level or via the controller constructor), the analyzer understands this context and will **not** flag direct property access:

```php
// Route-level middleware
Route::get('/profile', [ProfileController::class, 'show'])->middleware('auth');

// OR constructor-level middleware
public function __construct()
{
    $this->middleware('auth');
}

// Now safe — the analyzer recognizes the auth-protected context
public function show()
{
    $name = Auth::user()->name;      // Not flagged: method is auth-gated
    $email = auth()->user()->email;  // Not flagged: method is auth-gated
    return view('profile', compact('name', 'email'));
}
```

**Option 2: Use null-safe operator for mixed contexts (PHP 8.0+)**

```php
// Safe regardless of middleware — works for guest-accessible routes too
public function show()
{
    $name = Auth::user()?->name ?? 'Guest';
    $email = auth()->user()?->email ?? '';
    $userId = $request->user()?->id;
    return view('profile', compact('name', 'email'));
}
```

**Scenario 4: FormRequest With Unconditional Authorization**

The analyzer flags `FormRequest::authorize()` methods that return `true` unconditionally, meaning _any_ user (including unauthenticated ones) can submit the form. It also flags a FormRequest that declares no `authorize()` method at all, because Laravel then authorizes every request. This is only flagged when the FormRequest is injected into a sensitive, unprotected controller action; orphaned FormRequests and those used in auth-gated actions are skipped.

```php
// BAD - Anyone can submit, no real authorization check
class UpdatePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Flagged: anyone can call this action
    }

    public function rules(): array
    {
        return ['title' => 'required|string|max:255'];
    }
}
```

```php
// BAD - No authorize() method: Laravel authorizes every request
class UpdatePostRequest extends FormRequest
{
    public function rules(): array
    {
        return ['title' => 'required|string|max:255'];
    }
}
```

```php
// GOOD - Check that the user actually owns the resource
class UpdatePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        $post = $this->route('post');
        return $this->user()->can('update', $post);
    }

    public function rules(): array
    {
        return ['title' => 'required|string|max:255'];
    }
}

// GOOD - Delegate to a Gate or Policy
class UpdatePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('update-post', $this->route('post'));
    }
}
```

::: tip
If the controller action is already protected by `auth` middleware, the FormRequest `authorize()` returning `true` is not flagged (the middleware already guarantees the user is authenticated). The flag only appears when there is no surrounding auth context.
:::

### Proper Fix (25 minutes)

Implement comprehensive authentication and authorization across your application:

**1. Protect Routes with Middleware**

```php
// routes/web.php

// Public routes (no auth required)
Route::get('/', [HomeController::class, 'index']);
Route::get('/about', [PageController::class, 'about']);

// Authentication routes (public)
Route::get('/login', [AuthController::class, 'showLogin']);
Route::post('/login', [AuthController::class, 'login']);

// Protected routes - Require authentication
Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::resource('posts', PostController::class);
});

// Admin routes - Require authentication + admin role
Route::middleware(['auth', 'admin'])->prefix('admin')->group(function () {
    Route::get('/users', [Admin\UserController::class, 'index']);
    Route::delete('/users/{id}', [Admin\UserController::class, 'destroy']);
});

// API routes with Sanctum
Route::middleware(['auth:sanctum'])->prefix('api')->group(function () {
    Route::get('/user', fn() => Auth::user());
    Route::apiResource('posts', Api\PostController::class);
});
```

**2. Add Controller-Level Authentication**

```php
// app/Http/Controllers/PostController.php

namespace App\Http\Controllers;

class PostController extends Controller
{
    public function __construct()
    {
        // Require auth for all methods
        $this->middleware('auth');

        // Or require auth only for specific methods
        $this->middleware('auth')->only(['create', 'store', 'edit', 'update', 'destroy']);

        // Or require auth except for specific methods
        $this->middleware('auth')->except(['index', 'show']);
    }

    public function destroy($id)
    {
        // Now safe - middleware ensures user is authenticated
        $post = Post::findOrFail($id);
        $post->delete();
        return redirect('/posts');
    }
}
```

**3. Implement Authorization with Policies**

```php
// app/Policies/PostPolicy.php

namespace App\Policies;

use App\Models\Post;
use App\Models\User;

class PostPolicy
{
    public function update(User $user, Post $post): bool
    {
        // Only the post owner can update
        return $user->id === $post->user_id;
    }

    public function delete(User $user, Post $post): bool
    {
        // Owner or admin can delete
        return $user->id === $post->user_id || $user->isAdmin();
    }
}

// Register in AuthServiceProvider
protected $policies = [
    Post::class => PostPolicy::class,
];

// Use in controller
public function update(Request $request, Post $post)
{
    $this->authorize('update', $post);
    $post->update($request->validated());
    return redirect('/posts');
}

public function destroy(Post $post)
{
    $this->authorize('delete', $post);
    $post->delete();
    return redirect('/posts');
}
```

**4. Use Gates for Simple Authorization**

```php
// app/Providers/AuthServiceProvider.php

use Illuminate\Support\Facades\Gate;

public function boot()
{
    Gate::define('manage-users', function (User $user) {
        return $user->role === 'admin';
    });

    Gate::define('publish-posts', function (User $user) {
        return $user->role === 'editor' || $user->role === 'admin';
    });
}

// Use in controllers
public function publish(Post $post)
{
    Gate::authorize('publish-posts');
    $post->published_at = now();
    $post->save();
    return redirect('/posts');
}
```

**5. Resource Controllers with Authorization**

```php
// Automatic authentication and authorization for resource routes
Route::middleware(['auth'])->group(function () {
    Route::resource('posts', PostController::class);
});

class PostController extends Controller
{
    public function __construct()
    {
        // Automatically authorize using policies
        $this->authorizeResource(Post::class, 'post');
    }

    // Laravel automatically calls policy methods:
    // - viewAny for index
    // - view for show
    // - create for create/store
    // - update for edit/update
    // - delete for destroy
}
```

**6. Testing Authentication**

```php
// tests/Feature/AuthenticationTest.php

use Tests\TestCase;
use App\Models\User;

class AuthenticationTest extends TestCase
{
    public function test_guests_cannot_access_protected_routes()
    {
        $response = $this->post('/posts', ['title' => 'Test']);
        $response->assertRedirect('/login');
    }

    public function test_authenticated_users_can_create_posts()
    {
        $user = User::factory()->create();
        $response = $this->actingAs($user)->post('/posts', [
            'title' => 'Test Post'
        ]);
        $response->assertSuccessful();
    }

    public function test_users_cannot_delete_others_posts()
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $post = Post::factory()->create(['user_id' => $owner->id]);

        $response = $this->actingAs($otherUser)->delete("/posts/{$post->id}");
        $response->assertForbidden();
    }
}
```

#### Public Routes (Glob Matching)

By default, the analyzer recognizes these public route paths and skips them:

`/login`, `/register`, `/password/reset`, `/password/email`, `/forgot-password`, `/reset-password`, `/email/verify`, `/health`, `/status`, `/up`

Matching is **slash-insensitive** (a leading `/` is optional) and supports `fnmatch()` wildcards (`*`, `?`) — the same globbing convention used by `ignore_errors` `path_pattern`.

To add custom public routes, publish the config and add patterns to the `public_routes` array:

```bash
php artisan vendor:publish --tag=shieldci-config
```

Then in `config/shieldci.php`:

```php
'analyzers' => [
    'security' => [
        'enabled' => true,

        'authentication-authorization' => [
            'public_routes' => [
                '/webhooks/stripe',
                '/webhooks/*',         // Wildcard: matches every route under /webhooks
                '/satis/auth',
                '/auth/login',         // If your login route is nested
                '/api/oauth/token',
            ],
        ],
    ],
],
```

::: tip
Each entry is an `fnmatch()` glob. Exact paths (`/webhooks/stripe`) match exactly; wildcards (`/webhooks/*`, `/users/?`) match a family of routes. The leading slash is optional, so `webhooks/stripe` and `/webhooks/stripe` behave identically.

A route file registered under several prefixes (for example by `withRouting()` and by a service provider) serves its routes at each of those URLs. A route is skipped only when every URL it is served at matches a pattern, so list each one or use a wildcard.
:::

::: info Fully-Public Route Groups
A route **group** is not flagged when *every* route nested inside it is public or protects itself — either whitelisted in `public_routes`, registered with guest middleware, declared with `withoutMiddleware('auth')`, or carrying its own `auth` middleware. A group is still flagged if it wraps even one route that needs protection.

Guest middleware is the `guest` alias or the `RedirectIfAuthenticated` class, with or without a guard, a class an alias map registers as `guest`, or an app class extending `RedirectIfAuthenticated` that keeps its `handle()`. It counts on the route, its group or its action array, and in its controller's middleware when that covers the method the route runs. Guest middleware the route or a group excludes does not count.
:::

#### What Counts as Authentication

A route is protected when Laravel runs authentication middleware for it. The analyzer reads it from the same places Laravel does:

- The `auth`, `auth:<guard>` and `auth.basic` aliases, and the `Authenticate` and `AuthenticateWithBasicAuth` classes, with or without a guard. An app class extending `Authenticate` counts unless it overrides `handle()`, `authenticate()` or `unauthenticated()`, since an override may let guests through.
- A middleware group that contains authentication or a `can:`, `role:` or `permission:` check, defined in `app/Http/Kernel.php`, with `$middleware->group()`, `appendToGroup()`, `prependToGroup()` or `web()`/`api()` (`append:` and `prepend:`) in `bootstrap/app.php`, or with the router's `middlewareGroup()`, `pushMiddlewareToGroup()` or `prependMiddlewareToGroup()` in a registered service provider's `boot()`. Removals in those places are applied, in the order Laravel runs them; a provider call inside an `if`, a loop or a closure is not credited, since it may not run.
- The `middleware` key of a route's action array, which replaces any `->middleware()` on the same registrar, and its `excluded_middleware` key.
- The controller's own middleware: a `HasMiddleware` controller's `middleware()` list, or each `$this->middleware(...)` call in its constructor, when it covers every method the route runs. Any of the authentication forms above counts there, as does a group name or another alias for one of them. An app class that takes `handle()`, `authenticate()` or `unauthenticated()` from a trait does not count.
- A bare method name inside `Route::controller(OrderController::class)->group(...)`, which runs on that controller.
- The middleware a route file is registered with, such as `Route::middleware('auth')->group(base_path('routes/members.php'))` in `withRouting(then: ...)`, a service provider, or at the top level of another route file that is itself loaded, when every registration of that file applies authentication (with any guard: `auth` on one and `auth:sanctum` on another both count). If any registration cannot be read, its routes are checked on their own middleware.
- A `withoutMiddleware()` or `excluded_middleware` in a registered file that removes authentication (`auth`, `auth:<guard>` or the `Authenticate` class) on a route, on the registrar before it, on a resource or on a group callback applies only to those routes: the file's other routes keep the registration's middleware. Any other exclusion keeps the registration's middleware when every name it excludes is provably not a middleware group and does not remove authentication: a name with a parameter such as `throttle:api`, a class, or a bare alias such as `throttle` or `verified` that maps to a class. An exclusion of a group name or a name the analyzer cannot resolve checks the file's routes on their own middleware.
- The middleware of a group whose callback requires a route file directly, such as `Route::middleware('auth')->group(function () { require __DIR__.'/members.php'; })`, also as `return require ...;` or `$routes = require ...;`, and on `$router->group(['middleware' => 'auth'], ...)` or `$router->middleware('auth')->group(...)` where `$router` is the router Laravel passes in. A require inside a macro, a stored closure, a function, an `if` or a loop is not credited, since it may run outside the group or not at all.
- `can:` middleware, from `->can('manage')` or, on Laravel 11 and later, a `'can' => [['manage']]` group attribute or action key.
- A resource's middleware per action, as Laravel builds it: `->middlewareFor()` and `->withoutMiddlewareFor()`, and the `middleware`, `excluded_middleware` and `middleware_for` keys of its options array. A resource is flagged when one of its write actions (`store`, `update`, `destroy`) runs without authentication; its read actions are checked as GET routes. A later `->middleware()` on a resource replaces the middleware set before it, including the registrar's, and only its first argument applies.

`withoutMiddleware()` excludes only its first argument (a name or a list), as in Laravel, on groups and on routes alike. Excluding the `Authenticate` class removes a plain `auth` (and an `auth` alias pointing at a subclass of it), but keeps `auth:<guard>` and `auth.basic`, as Laravel's router does. A route that excludes `auth`, `Authenticate` or `AuthenticateWithBasicAuth` itself, with `withoutMiddleware()` or the `excluded_middleware` key of its action array, is read as deliberately public, even when its controller applies authentication. Excluding `auth` or `auth.basic` keeps an `auth:<guard>` (or `Authenticate::class.':<guard>'`) written directly on the route, in its controller's middleware, in its route file's registration or in a middleware group the route uses, since Laravel's router excludes only the exact name. Likewise, excluding `auth:<guard>` keeps a plain `auth` or `Authenticate` class. A group member is kept only when the group has a single definition the analyzer can read and nothing else in the application may change the group at runtime; otherwise the member is read as removed.

```php
// None of these routes is flagged
Route::middleware('members')->group(function () {   // 'members' => ['web', 'auth']
    Route::post('/settings', [SettingsController::class, 'update']);
});

Route::post('/invoices', ['middleware' => 'auth', 'uses' => 'App\Http\Controllers\InvoiceController@store']);

Route::controller(OrderController::class)->middleware('auth')->group(function () {
    Route::post('/orders', 'store');
});

Route::resource('photos', PhotoController::class)
    ->middlewareFor(['store', 'update', 'destroy'], 'auth');
```

#### Custom Auth Middleware Detection

The analyzer automatically detects custom middleware classes used via `->middleware(YourMiddleware::class)`. It introspects the middleware source file for authentication signals:

- `$request->bearerToken()` - bearer token extraction
- `$request->getPassword()` - HTTP Basic Auth password extraction
- `AuthenticationException` - Laravel's auth exception
- `AuthenticatesRequests` - Laravel's auth interface
- `Illuminate\Contracts\Auth\Factory` - Auth factory injection
- `Auth $auth` - Auth factory injected via constructor type-hint

```php
// This route will NOT be flagged — ValidateApiToken uses bearerToken()
Route::post('/reports', [ReportController::class, 'store'])
    ->middleware(ValidateApiToken::class);
```

## References

- [Laravel Authentication Documentation](https://laravel.com/docs/authentication)
- [Laravel Authorization Documentation](https://laravel.com/docs/authorization)
- [Laravel Policies](https://laravel.com/docs/authorization#creating-policies)
- [Laravel Gates](https://laravel.com/docs/authorization#gates)
- [Laravel Sanctum (API Authentication)](https://laravel.com/docs/sanctum)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

## Related Analyzers

- [CSRF Protection Analyzer](/analyzers/security/csrf-protection) - Validates CSRF token requirements
- [Application Key Analyzer](/analyzers/security/app-key-security) - Ensures encryption keys are secure
- [Cookie Analyzer](/analyzers/security/cookie) - Validates session cookie security configuration
- [Debug Mode Analyzer](/analyzers/security/debug-mode) - Prevents debug mode in production
