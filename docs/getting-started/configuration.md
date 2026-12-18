---
title: Configuration
description: Configure ShieldCI analyzers, set severity thresholds, exclude paths, and tailor the analysis rules for your specific Laravel application needs
tags: laravel,configuration,analyzers,settings,customization
icon: settings
outline: [2, 3]
---

# Configuration

ShieldCI works great out-of-the-box with zero configuration, but offers extensive customization options for advanced use cases.

## Quick Start

**Option 1: Use Defaults (Recommended)**
```bash
# No configuration needed
php artisan shield:analyze
```

**Option 2: Generate Config File**
```bash
php artisan vendor:publish --tag=shieldci-config
```

This creates `config/shieldci.php` with all available options.

## Configuration File Structure

### Basic Configuration

```php
<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Analysis Configuration
    |--------------------------------------------------------------------------
    | Control the overall behavior of ShieldCI analysis.
    */
    'enabled' => env('SHIELDCI_ENABLED', true),
    'timeout' => env('SHIELDCI_TIMEOUT', 300), // seconds
    'memory_limit' => env('SHIELDCI_MEMORY_LIMIT', '512M'),
    
    /*
    |--------------------------------------------------------------------------
    | ShieldCI Platform Integration
    |--------------------------------------------------------------------------
    |
    | Connect to the ShieldCI platform for centralized dashboards, historical
    | trends, and team-wide visibility. Sign up at https://shieldci.com
    |
    | These settings are optional. The package works fully offline without
    | any platform credentials configured.
    |
    */

    'token' => env('SHIELDCI_TOKEN'),
    'project_id' => env('SHIELDCI_PROJECT_ID'),
    'api_url' => env('SHIELDCI_API_URL', 'https://shieldci.com'),
    
    /*
    |--------------------------------------------------------------------------
    | Documentation Base URL
    |--------------------------------------------------------------------------
    |
    | Base URL for analyzer documentation
    |
    | URLs are auto-generated as: {base_url}/analyzers/{category}/{analyzer-id}
    | Example: https://docs.shieldci.com/analyzers/security/sql-injection
    |
    */

    'docs_base_url' => env('SHIELDCI_DOCS_URL', 'https://docs.shieldci.com'),

    /*
    |--------------------------------------------------------------------------
    | Analysis Paths
    |--------------------------------------------------------------------------
    | Directories to analyze (relative to project root)
    */
    'paths' => [
        'analyze' => [
            'app',
            'config',
            'database',
            'routes',
            'resources/views',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Excluded Paths
    |--------------------------------------------------------------------------
    | Directories to skip during analysis (glob patterns)
    */
    'excluded_paths' => [
        'vendor/*',
        'node_modules/*',
        'storage/*',
        'bootstrap/cache/*',
        'tests/*',
    ],

    /*
    |--------------------------------------------------------------------------
    | Analyzer Categories
    |--------------------------------------------------------------------------
    | Enable or disable entire categories of analyzers, and configure
    | category-specific analyzer settings.
    */
    'analyzers' => [
        'security' => [
            'enabled' => env('SHIELDCI_SECURITY_ANALYZERS', true),
        ],
        'performance' => [
            'enabled' => env('SHIELDCI_PERFORMANCE_ANALYZERS', true),
        ],
        'reliability' => [
            'enabled' => env('SHIELDCI_RELIABILITY_ANALYZERS', true),
        ],
        'code-quality' => [
            'enabled' => env('SHIELDCI_CODE_QUALITY_ANALYZERS', true),
        ],
        'best-practices' => [
            'enabled' => env('SHIELDCI_BEST_PRACTICES_ANALYZERS', true),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Disabled Analyzers
    |--------------------------------------------------------------------------
    | Disable specific analyzers by their ID.
    */
    'disabled_analyzers' => [
        // 'sql-injection',
    ],

    /*
    |--------------------------------------------------------------------------
    | Reporting Configuration
    |--------------------------------------------------------------------------
    */
    'report' => [
        'format' => env('SHIELDCI_REPORT_FORMAT', 'console'), // console or json
        'output_file' => null,
        'show_recommendations' => env('SHIELDCI_SHOW_RECOMMENDATIONS', true),
        'show_code_snippets' => env('SHIELDCI_SHOW_CODE_SNIPPETS', true),
        'snippet_context_lines' => env('SHIELDCI_SNIPPET_CONTEXT_LINES', 8), // Lines before/after the issue
        'snippet_plain_mode' => env('SHIELDCI_SNIPPET_PLAIN_MODE', false), // Disable ANSI colors for copy-paste
        'snippet_syntax_highlighting' => env('SHIELDCI_SNIPPET_SYNTAX_HIGHLIGHTING', true), // Enable PHP syntax highlighting
        'max_issues_per_check' => env('SHIELDCI_MAX_ISSUES', 5), // Limit displayed issues per check
        'send_to_api' => env('SHIELDCI_SEND_TO_API', false),
    ],

    /*
    |--------------------------------------------------------------------------
    | CI/CD Failure Threshold
    |--------------------------------------------------------------------------
    | Exit with error code if issues of this severity are found
    | Options: never, critical, high, medium, low
    */
    'fail_on' => env('SHIELDCI_FAIL_ON', 'high'),
    'fail_threshold' => env('SHIELDCI_FAIL_THRESHOLD', null), // minimum score to pass (0-100)
];
```

## Analyzer Configuration

### Enable/Disable ShieldCI

**Globally enable or disable ShieldCI:**
```php
'enabled' => env('SHIELDCI_ENABLED', true),
```

Set `SHIELDCI_ENABLED=false` in your `.env` to completely disable ShieldCI.

### Enabling/Disabling Analyzers

**Run specific categories:**
```php
'analyzers' => [
    // Run all security analyzers
    'security' => [
        'enabled' => env('SHIELDCI_SECURITY_ANALYZERS', true),
    ],
    // Run all performance analyzers
    'performance' => [
        'enabled' => env('SHIELDCI_PERFORMANCE_ANALYZERS', true),
    ],
    // Skip reliability analyzers
    'reliability' => [
        'enabled' => env('SHIELDCI_RELIABILITY_ANALYZERS', false),
    ],
    // Run all code quality analyzers
    'code-quality' => [
        'enabled' => env('SHIELDCI_CODE_QUALITY_ANALYZERS', true),
    ],
    // Run all best practices analyzers
    'best-practices' => [
        'enabled' => env('SHIELDCI_BEST_PRACTICES_ANALYZERS', true),
    ],
],
```

**Configure category-specific analyzer settings:**
```php
'analyzers' => [
    'code-quality' => [
        'enabled' => env('SHIELDCI_CODE_QUALITY_ANALYZERS', true),
        // Configure method length analyzer
        'method_length' => [
            'threshold' => 60,  // Custom threshold (default: 50)
            'exclude_patterns' => ['get*', 'set*', 'is*', 'has*', 'can*'],
        ],
        // Configure nesting depth analyzer
        'nesting_depth' => [
            'threshold' => 5,  // Custom threshold (default: 4)
        ],
    ],
],
```

**Disable specific analyzers:**
```php
'disabled_analyzers' => [
    'license-compliance',      // Skip GPL/AGPL checks
    'vulnerable-dependencies', // Skip dependency scanning
],
```

**Note:** To run only specific analyzers, disable entire categories and use `--analyzer` flag:
```bash
php artisan shield:analyze --analyzer=sql-injection
```

### Guest URL Override

Authentication-related analyzers auto-detect your login route. Override it if your app uses a non-standard URL:

```php
'guest_url' => env('SHIELDCI_GUEST_URL'),
```

```ini
SHIELDCI_GUEST_URL=/auth/sign-in
```

Leave unset to use auto-detection (checks common patterns like `/login`, `/auth/login`, `/sign-in`).

### Security Advisory Source

Configure the API used to fetch PHP vulnerability data for the [Vulnerable Dependencies](/analyzers/security/vulnerable-dependencies) analyzer:

```php
'security_advisories' => [
    'source' => env('SHIELDCI_ADVISORY_SOURCE', 'https://api.osv.dev/v1/querybatch'),
],
```

The default source is the [OSV API](https://osv.dev) (Open Source Vulnerability database). Override only if you're running a self-hosted advisory mirror or operating in a network-restricted environment.

## Path Configuration

### Custom Analysis Paths

**Analyze specific directories:**
```php
'paths' => [
    'analyze' => [
        'app/Http/Controllers',  // Only controllers
        'app/Models',           // Only models
        'routes',               // Only routes
    ],
],
```

**Analyze microservices structure:**
```php
'paths' => [
    'analyze' => [
        'services/auth/app',
        'services/payments/app',
        'services/notifications/app',
    ],
],
```

### Exclude Patterns

**Glob patterns:**
```php
'excluded_paths' => [
    'vendor/*',
    'node_modules/*',
    'storage/*',
    'app/Legacy/**',         // Exclude legacy code
    'tests/Fixtures/**',     // Exclude test fixtures
],
```

**Note:** Blade templates are analyzed by default. To exclude them, add to `excluded_paths`:
```php
'excluded_paths' => [
    'resources/views/*.blade.php',
],
```

## Output Configuration

### Console Output

**Default (colorized, detailed):**
```php
'report' => [
    'format' => 'console',
    'show_code_snippets' => true,
    'show_recommendations' => true,
],
```

### JSON Output

**Structured data for automation:**
```php
'report' => [
    'format' => 'json',
    'output_file' => 'storage/shieldci-results.json',
],
```

**Example JSON output:**
```json
{
  "status": "failed",
  "timestamp": "2025-01-15T10:30:00Z",
  "summary": {
    "total": 12,
    "critical": 3,
    "high": 4,
    "medium": 3,
    "low": 2
  },
  "issues": [...]
}
```

### Output to File

**Save report to file:**
```bash
php artisan shield:analyze --output=results.json
```

Or configure default output file:
```php
'report' => [
    'format' => 'json',
    'output_file' => 'storage/shieldci-results.json',
],
```

## CI/CD Configuration

### Exit Codes

**Control when CI/CD fails:**
```php
'fail_on' => 'critical',  // Fail only on critical issues
```

Options:
- `'never'` - Never fail CI (warning only)
- `'critical'` - Only critical issues fail CI
- `'high'` - Critical + high issues fail CI
- `'medium'` - Critical + high + medium fail CI
- `'low'` - Any issue fails CI

**CI Mode:**

Activate via the `--ci` flag. No config key or environment variable needed:
```bash
php artisan shield:analyze --ci
```

When CI mode is active, only analyzers that support CI run. Optionally tune which analyzers run via config:
```php
'ci_mode_analyzers' => [
    // Whitelist: Only these analyzers run in CI mode
    // Leave empty to use each analyzer's $runInCI property
],

'ci_mode_exclude_analyzers' => [
    // Blacklist: Exclude these analyzers in CI mode
],
```

## Baseline & Ignoring Issues

### Create Baseline

**Ignore existing issues:**
```bash
php artisan shield:baseline
```

**Command Options:**

| Option | Description |
|--------|-------------|
| `--merge` | Merge with existing baseline instead of overwriting |
| `--ci` | Generate baseline for CI mode (only CI-compatible analyzers) |

**Examples:**
```bash
# Create new baseline (overwrites existing)
php artisan shield:baseline

# Merge new issues into existing baseline
php artisan shield:baseline --merge

# Create baseline for CI-compatible analyzers only
php artisan shield:baseline --ci

# Combine options
php artisan shield:baseline --merge --ci
```

This creates `.shieldci-baseline.json` with all current issues:
```json
{
  "version": "1.0.0",
  "created_at": "2025-01-15T10:30:00Z",
  "issues": {
    "debug-mode-001": {
      "file": "config/app.php",
      "line": 46,
      "hash": "abc123..."
    }
  }
}
```

**Use baseline:**
```bash
php artisan shield:analyze --baseline
```

Or configure baseline file location:
```php
'baseline_file' => base_path('.shieldci-baseline.json'),
```

Future runs with `--baseline` flag only report **new** issues introduced after baseline creation.

### Ignoring Issues

ShieldCI provides two mechanisms for handling issues: `ignore_errors` (takes matching issues out of the result) and `dont_report` (shows issues but doesn't fail CI).

#### Ignore Errors

Issues matching `ignore_errors` rules leave the analyzer's issue list, so they no longer count toward its status or the exit code. They are still recorded: the console shows how many each analyzer had suppressed, and JSON output and the uploaded report keep each one, with its code snippet if it has one, under `suppressed_issues`.

**Ignore exact file and exact message:**
```php
'ignore_errors' => [
    'sql-injection' => [
        [
            'path' => 'app/Legacy/OldController.php',
            'message' => 'Potential SQL injection: DB::select() with string concatenation or user input',
        ],
    ],
],
```

**Ignore using patterns:**
```php
'ignore_errors' => [
    'xss-vulnerabilities' => [
        [
            'path_pattern' => 'app/Legacy/*.php',
            'message_pattern' => 'Potential XSS*',
        ],
    ],
],
```

**Ignore all issues in a specific file:**
```php
'ignore_errors' => [
    'sql-injection' => [
        ['path' => 'app/Models/OldModel.php'],
    ],
],
```

**Ignore specific message across all files:**
```php
'ignore_errors' => [
    'debug-mode' => [
        ['message_pattern' => 'Debug function ray()*'],
    ],
],
```

**Multiple rules for same analyzer:**
```php
'ignore_errors' => [
    'xss-vulnerabilities' => [
        ['path_pattern' => 'app/Legacy/*.php'],
        ['path_pattern' => 'app/Admin/Old*.php'],
        ['message' => 'Unescaped blade output with possible user input'],
    ],
],
```

**Matching Rules:**

- `path`: Exact match only (normalized for Windows/Unix compatibility)
- `path_pattern`: Glob pattern using fnmatch (supports wildcards and globstars)
- `message`: Exact match only (case-sensitive)
- `message_pattern`: Laravel `Str::is()` pattern, where only `*` is a wildcard (`?` and `[` match themselves), matched against the issue's message and also its recommendation, so keep it specific: `'*production*'` also matches every issue whose recommendation mentions production
- Both path AND message must match if both are specified
- If only path criteria specified: matches ANY message in that path
- If only message criteria specified: matches ANY path with that message

#### Don't Report (Informational Only)

Analyzers in `dont_report` run normally and show in the report, but **don't affect the exit code**. Useful for gradual adoption or informational checks.

```php
'dont_report' => [
    'missing-error-tracking',  // Shows in report but doesn't fail CI
],
```

**Behavior:**
- Analyzers run normally and show in report output
- Issues are displayed in console/JSON output
- Exit code is not affected (won't fail CI/CD)
- Excluded from the score compared against `fail_threshold`, so waiving an analyzer cannot fail the build through the threshold instead
- Can be auto-populated by `php artisan shield:baseline`, which adds any analyzer that fails without naming a specific issue
- Merged with the baseline's `dont_report` when using `--baseline`, for findings

An analyzer that **could not run** is never added to the baseline automatically, and is waived by this config value only. It produced no verdict, so waiving it is a decision only you can make, and a baseline taken while one was broken would otherwise hide it permanently.

#### Comparison: ignore_errors vs dont_report vs disabled_analyzers

| Feature | `ignore_errors` | `dont_report` | `disabled_analyzers` |
|---------|----------------|---------------|---------------------|
| Analyzer runs? | ✅ Yes | ✅ Yes | ❌ No |
| Shows in report? | ❌ No (filtered out) | ✅ Yes | ❌ No |
| Affects exit code? | ❌ No | ❌ No | ❌ No |
| Granularity | Per-issue (file/message) | Per-analyzer | Per-analyzer |
| Use case | Known false positives | Gradual adoption | Not applicable to project |

**When to use each:**
- **`ignore_errors`**: You've reviewed specific issues and determined they're false positives or acceptable risks
- **`dont_report`**: You want visibility into issues but don't want them to fail CI (yet)
- **`disabled_analyzers`**: The analyzer doesn't apply to your project at all

::: tip Configuration Validation
ShieldCI validates your `ignore_errors` configuration and displays warnings for:
- Unknown analyzer IDs
- Invalid rule structure
- Empty rules (missing matching criteria)
- Conflicting keys (both `path` and `path_pattern` in same rule)
- Conflicting keys (both `message` and `message_pattern` in same rule)
- Invalid glob patterns (e.g., `**` without `/`)

These warnings don't block execution but help you fix configuration issues.
:::

### Inline Suppression

Suppress specific issues directly in your source code with `@shieldci-ignore` comments. Supported placements:

- **Same line** as the flagged code
- **Line immediately above** the flagged code
- **Inside a multi-line docblock** immediately above the flagged code

**Suppress all analyzers on a line:**
```php
// @shieldci-ignore
$result = DB::select("SELECT * FROM users WHERE id = $id");
```

**Suppress a specific analyzer:**
```php
// @shieldci-ignore sql-injection
$result = DB::select("SELECT * FROM users WHERE id = $id");
```

**Suppress multiple analyzers (comma-separated, no spaces):**
```php
// @shieldci-ignore sql-injection,xss-vulnerabilities
echo DB::select("SELECT * FROM users WHERE name = '$name'");
```

**Same-line placement:**
```php
$result = DB::select("SELECT * FROM users"); // @shieldci-ignore sql-injection
```

**Standalone suppress docblock:**
```php
/**
 * @shieldci-ignore
 */
public function boot(): void { ... }
```

**Inside an existing docblock** (most common - no need to add a separate comment):
```php
/**
 * @param string $name
 * @return User
 * @shieldci-ignore sql-injection
 */
public function getUser(string $name): User { ... }
```

**Supported comment styles:**
```php
// @shieldci-ignore            (double-slash)
# @shieldci-ignore             (hash)
/* @shieldci-ignore */         (block comment, single line)
/** @shieldci-ignore */        (docblock, single line)
/**
 * @shieldci-ignore            (multi-line docblock)
 */
```

::: tip When to use inline suppression vs config
- **`@shieldci-ignore`**: Best for isolated false positives where the surrounding code makes the intent clear
- **`ignore_errors`**: Best for suppressing patterns across multiple files or entire directories
- **`dont_report`**: Best when you want visibility but don't want CI failures
:::

## Performance Configuration

### Memory and Timeout

**Configure memory limit:**
```php
'memory_limit' => env('SHIELDCI_MEMORY_LIMIT', '512M'),
```

**Configure timeout:**
```php
'timeout' => env('SHIELDCI_TIMEOUT', 300),  // seconds
```

**Note:** Performance optimizations like caching and parallel execution are handled automatically by ShieldCI.

## Environment-Specific Configuration

### Different configs per environment

**config/shieldci.php:**
```php
return [
    'analyzers' => [
        'security' => [
            'enabled' => env('SHIELDCI_SECURITY_ANALYZERS', true),
        ],
        'performance' => [
            'enabled' => env('SHIELDCI_PERFORMANCE_ANALYZERS', true),
        ],
        'reliability' => [
            'enabled' => env('APP_ENV') !== 'production',
        ],
        'code-quality' => [
            'enabled' => env('APP_ENV') !== 'production',
        ],
        'best-practices' => [
            'enabled' => env('APP_ENV') !== 'production',
        ],
    ],

    'fail_on' => env('SHIELDCI_FAIL_ON', 'high'),
];
```

**.env:**
```ini
# Development
SHIELDCI_FAIL_ON=medium

# Production
SHIELDCI_FAIL_ON=critical
```

### Environment Mapping

**Map custom environment names to standard types:**
```php
'environment_mapping' => [
    // Multi-region deployments
    'production-us' => 'production',
    'production-eu' => 'production',
    
    // Blue-green deployments
    'production-blue' => 'production',
    'production-green' => 'production',
    
    // Preview environments
    'staging-preview' => 'staging',
    'staging-pr-123' => 'staging',
],
```

This allows analyzers that check for `production` or `staging` environments to work with your custom environment names. Standard environments (`local`, `development`, `staging`, `production`, `testing`) don't need mapping.

## Reporting Configuration

**Configure report format and output:**
```php
'report' => [
    'format' => env('SHIELDCI_REPORT_FORMAT', 'console'),  // console or json
    'output_file' => null,  // Set to save report automatically
    'show_recommendations' => env('SHIELDCI_SHOW_RECOMMENDATIONS', true),
    'show_code_snippets' => env('SHIELDCI_SHOW_CODE_SNIPPETS', true),
    'snippet_context_lines' => env('SHIELDCI_SNIPPET_CONTEXT_LINES', 8),
    'snippet_plain_mode' => env('SHIELDCI_SNIPPET_PLAIN_MODE', false),
    'snippet_syntax_highlighting' => env('SHIELDCI_SNIPPET_SYNTAX_HIGHLIGHTING', true),
    'max_issues_per_check' => env('SHIELDCI_MAX_ISSUES', 5),  // Limit displayed issues per analyzer
],
```

### Code Snippet Display

ShieldCI can display code snippets around detected issues for better context and faster understanding.

**Enable/Disable Code Snippets:**
```php
'report' => [
    'show_code_snippets' => true,  // Master switch
],
```

**Configure Context Lines:**
```php
'report' => [
    'snippet_context_lines' => 8,  // Lines before/after the issue (default: 8)
],
```

The default of 8 lines provides good context while maintaining readable output. Adjust based on your needs:
- **5 lines**: Minimal context, cleaner output
- **8 lines**: Balanced (recommended)
- **10 lines**: Maximum context for complex issues

**Plain Text Mode (Copy-Paste Friendly):**
```php
'report' => [
    'snippet_plain_mode' => false,  // Default: false (colors enabled)
],
```

When enabled, code snippets are displayed without ANSI color codes, making them perfect for:
- Copying to GitHub issues
- Documentation
- Bug reports
- Slack/Discord messages
- CI/CD logs

**Syntax Highlighting:**
```php
'report' => [
    'snippet_syntax_highlighting' => true,  // Default: true
],
```

When enabled, PHP code is syntax-highlighted with colors:
- **Keywords** (cyan): `public`, `function`, `class`, `if`, `return`
- **Variables** (green): `$user`, `$data`, `$request`
- **Strings** (yellow): `'hello'`, `"world"`
- **Numbers** (magenta): `42`, `3.14`
- **Comments** (gray): `// comment`, `/* block */`

**Example Output (With Highlighting):**

```
At app/Http/Controllers/UserController.php:45.

  Code Preview:
    37    class UserController extends Controller
    38    {
    39        public function update(Request $request, User $user)
    40        {
    ...
    43            $data = $request->all();
    44            $user = auth()->user();
    45 →          return $user->update($data);  // Mass assignment!
    46            return redirect()->back();
    47        }
```

**Smart Context Expansion:**

ShieldCI automatically detects and includes method/class signatures when an issue occurs inside a method, even if the signature is outside the normal context window. This provides crucial context about WHERE the issue occurs.

Detection patterns:
- Class, interface, trait, enum declarations
- Public, protected, private method signatures
- Searches up to 15 lines above the issue

::: tip Code Snippet Performance
Code snippets add minimal overhead (~10ms per analyzer). They only read the necessary lines from files and are cached per issue. The performance impact is negligible compared to analyzer execution time.
:::

::: info Smart Features
- **Auto-expansion**: Automatically includes method/class signatures for context
- **Line truncation**: Long lines are truncated to 250 characters to prevent wrapping
- **Lazy loading**: Snippets are only generated when needed
- **JSON support**: Code snippets are automatically included in JSON output
:::

### Output Control

**Limit Displayed Issues:**
```php
'report' => [
    'max_issues_per_check' => 5,  // Show max 5 issues per analyzer
],
```

When an analyzer finds more issues than this limit, only the first N issues are displayed with a "... and X more issue(s)" message. The full list is always available in JSON output.

**Note:** This limit applies to console output only, so code snippets appear in the console for the displayed issues only. JSON output and reports sent to the ShieldCI platform include every issue, each with its code snippet where it has one (unless `show_code_snippets` is `false`).

**Output Size Estimates:**

| Config | Lines per Issue | Lines per Analyzer (5 issues) |
|--------|----------------|-------------------------------|
| No snippets | ~1 line | ~5 lines |
| 5 context lines | ~12 lines | ~60 lines |
| 8 context lines (default) | ~18 lines | ~90 lines |
| 10 context lines | ~22 lines | ~110 lines |

## Platform Reporting

Send analysis results to the [ShieldCI platform](https://shieldci.com) for centralized dashboards, historical trends, and team visibility.

### Connect Your Project

Add your credentials to `.env`:

```ini
SHIELDCI_TOKEN=your_api_token
SHIELDCI_PROJECT_ID=your_project_id
```

Your API token and project ID are displayed when you create a project in the [ShieldCI dashboard](https://shieldci.com/dashboard).

### Sending Reports

**One-time — use the `--report` flag:**
```bash
php artisan shield:analyze --report
```

**Always — enable `send_to_api` in config:**
```php
'report' => [
    'send_to_api' => env('SHIELDCI_SEND_TO_API', false),
],
```

Or set `SHIELDCI_SEND_TO_API=true` in `.env`.

### Report Metadata

ShieldCI auto-detects git context in CI/CD environments. Override or supplement auto-detection with these flags:

| Flag | Description | Example |
|------|-------------|---------|
| `--git-branch=` | Git branch name | `--git-branch=main` |
| `--git-commit=` | Git commit SHA | `--git-commit=abc1234` |
| `--git-pr-number=` | Pull request number | `--git-pr-number=42` |
| `--git-repository=` | Repository `owner/name` | `--git-repository=acme/app` |
| `--git-base-branch=` | PR target branch | `--git-base-branch=main` |
| `--triggered-by=` | Override trigger source | `--triggered-by=ci_cd` |

**Trigger sources:** `manual` (default), `ci_cd`, `scheduled`

### CI Secrets

Never commit `SHIELDCI_TOKEN`. Store it as a secret in your CI provider and pass it to `shield:analyze --report`:

- **GitHub Actions**: *Settings > Secrets and variables > Actions*. Add a repository secret named `SHIELDCI_TOKEN`.
- **GitLab CI**: *Settings > CI/CD > Variables*. Add a variable with key `SHIELDCI_TOKEN`, set Visibility to **Masked**, and leave **Protected** unchecked.
- **Bitbucket Pipelines**: *Repository settings > Pipelines > Repository variables*. Add a variable named `SHIELDCI_TOKEN` and check **Secured**.

::: warning GitLab: leave "Protected" unchecked
GitLab only passes protected variables to pipelines on protected branches. Merge request pipelines from feature branches would run without `SHIELDCI_TOKEN`, so their reports would never be sent.
:::

::: code-group
```yaml [GitHub Actions]
# .github/workflows/shieldci.yml
name: ShieldCI Analysis
on: [push, pull_request]
jobs:
  shieldci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.2'
      - run: composer install --no-interaction
      - run: php artisan shield:analyze --report --ci
        env:
          SHIELDCI_TOKEN: ${{ secrets.SHIELDCI_TOKEN }}
```

```yaml [GitLab CI]
# .gitlab-ci.yml
workflow:
  rules:
    - if: $CI_MERGE_REQUEST_IID
    - if: $CI_COMMIT_BRANCH && $CI_OPEN_MERGE_REQUESTS
      when: never
    - if: $CI_COMMIT_BRANCH

shieldci:
  image: php:8.2-cli
  before_script:
    - apt-get update -qq && apt-get install -y -qq git unzip libzip-dev
    - docker-php-ext-install zip
    - curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
  script:
    - cp .env.example .env
    - echo "SHIELDCI_TOKEN=$SHIELDCI_TOKEN" >> .env
    - composer install --no-interaction
    - php artisan key:generate
    - php artisan shield:analyze --report --ci
```

```yaml [Bitbucket Pipelines]
# bitbucket-pipelines.yml
pipelines:
  default:
    - step:
        name: ShieldCI Analysis
        image: php:8.2-cli
        script:
          - apt-get update -qq && apt-get install -y -qq git unzip libzip-dev
          - docker-php-ext-install zip
          - curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer
          - cp .env.example .env
          - echo "SHIELDCI_TOKEN=$SHIELDCI_TOKEN" >> .env
          - composer install --no-interaction
          - php artisan key:generate
          - php artisan shield:analyze --report --ci
```
:::

::: info
`SHIELDCI_PROJECT_ID` is optional in CI. The token alone is enough to send reports.
:::

## Additional Configuration Options

### Fail Threshold

**Set minimum score to pass (0-100):**
```php
'fail_threshold' => env('SHIELDCI_FAIL_THRESHOLD', null),
```

If set, analysis will fail if the overall score is below this threshold. Useful for maintaining a minimum code quality score.

## Next Steps

- **[First Analysis](/getting-started/first-analysis)** - Run your first scan
- **[CI/CD Integration](/getting-started/ci-cd-integration)** - Set up automated analysis in your pipeline
- **[Troubleshooting](/getting-started/troubleshooting)** - Common issues and solutions
- **[Analyzers Reference](/analyzers/)** - Detailed analyzer documentation

## Configuration Reference

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | bool | `true` | Globally enable/disable ShieldCI |
| `timeout` | int | `300` | Analysis timeout in seconds |
| `memory_limit` | string | `'512M'` | PHP memory limit for analysis |
| `guest_url` | string\|null | `null` | Override login URL for authentication analyzers (auto-detected by default) |
| `security_advisories.source` | string | `'https://api.osv.dev/v1/querybatch'` | API endpoint for PHP security advisory data |
| `ci_mode_analyzers` | array | `[]` | Whitelist of analyzers to run in CI mode (use `--ci` flag to activate CI mode) |
| `ci_mode_exclude_analyzers` | array | `[]` | Blacklist of analyzers to exclude in CI mode |
| `environment_mapping` | array | `[]` | Map custom environment names to standard types |
| `analyzers` | array | All `enabled: true` | Enable/disable analyzer categories and configure analyzer-specific settings |
| `disabled_analyzers` | array | `[]` | Disable specific analyzers by ID (never run) |
| `dont_report` | array | `[]` | Analyzers to run but not affect exit code (shows in report) |
| `paths.analyze` | array | `['app', 'config', ...]` | Directories to analyze |
| `excluded_paths` | array | `['vendor/*', ...]` | Paths to skip (glob patterns) |
| `report.format` | string | `'console'` | Output format (console, json) |
| `report.output_file` | string\|null | `null` | Save report to file |
| `report.show_recommendations` | bool | `true` | Show recommendations in output |
| `report.show_code_snippets` | bool | `true` | Show code snippets in output |
| `report.snippet_context_lines` | int | `8` | Lines before/after issue in snippets |
| `report.snippet_plain_mode` | bool | `false` | Plain text mode (no ANSI colors) |
| `report.snippet_syntax_highlighting` | bool | `true` | PHP syntax highlighting in snippets |
| `report.max_issues_per_check` | int | `5` | Limit displayed issues per analyzer |
| `report.send_to_api` | bool | `false` | Send report to ShieldCI platform on every run (or use `--report` flag once) |
| `baseline_file` | string | `.shieldci-baseline.json` | Baseline file path |
| `ignore_errors` | array | `[]` | Ignore specific errors by analyzer (completely removes from report) |
| `fail_on` | string | `'high'` | Failure threshold for CI (never, critical, high, medium, low) |
| `fail_threshold` | int\|null | `null` | Minimum score to pass (0-100) |
