---
title: What is ShieldCI?
description: Overview of ShieldCI - a comprehensive Laravel code analysis and security auditing platform
tags: laravel,security,analysis,code-quality,static-analysis,vulnerability-scanner
icon: shield
outline: [2, 3]
---

# What is ShieldCI?

ShieldCI is a comprehensive automated static analysis platform for Laravel applications, designed to help developers maintain secure, high-performance, and high-quality code. It provides deterministic rule-based analysis, security scanning, and best practice enforcement for Laravel versions 9 and above.

## Overview

ShieldCI analyzes your Laravel codebase to identify:
- **Security vulnerabilities** - SQL injection, XSS, CSRF, authentication issues
- **Performance bottlenecks** - N+1 queries, inefficient caching, unoptimized configurations
- **Code quality issues** - Deprecated code, Laravel anti-patterns, maintainability concerns
- **Reliability problems** - Error handling gaps, session configuration issues, deployment risks
- **Best practice violations** - Laravel conventions, framework misuse, outdated patterns

## Why ShieldCI?

### Built for Laravel
ShieldCI is purpose-built for Laravel applications, understanding Laravel's conventions, patterns, and best practices. Unlike generic static analysis tools, ShieldCI knows:
- How Laravel's authentication system should be configured
- Which Eloquent patterns lead to N+1 queries
- How to properly secure Laravel applications
- What deployment configurations optimize performance

### Comprehensive Analysis

**155 Analyzers Across 5 Categories:**

1. **Security** (67 analyzers)
   - OWASP Top 10 2021 coverage
   - SQL injection, XSS, CSRF protection
   - Authentication & authorization checks
   - HTTP security headers
   - License compliance

2. **Performance** (33 analyzers)
   - Database query optimization
   - Caching configuration
   - Autoloader optimization
   - OPcache settings
   - Route and config caching

3. **Reliability** (28 analyzers)
   - Error handling & logging
   - Queue configuration
   - Session management
   - Environment configuration
   - Deployment readiness

4. **Code Quality** (8 analyzers)
   - Laravel best practices
   - Code duplication
   - Deprecated API usage
   - Maintainability metrics
   - Code complexity

5. **Best Practices** (19 analyzers)
   - Laravel conventions
   - Framework patterns
   - Testing practices
   - Documentation standards
   - Development environment

## Key Features

### Static Code Analysis
- **AST-based analysis** - Deep code inspection using PHP-Parser
- **Pattern detection** - Identifies Laravel anti-patterns and vulnerabilities
- **Contextual understanding** - Knows Laravel framework internals
- **Zero false positives** - Intelligent analysis reduces noise

### Security Scanning
- **OWASP coverage** - Comprehensive security vulnerability detection
- **Dependency scanning** - Identifies vulnerable packages (Composer + NPM)
- **License compliance** - Flags GPL/AGPL licenses in commercial apps
- **HTTP security** - Validates security headers and configurations

### Performance Optimization
- **N+1 query detection** - Identifies inefficient database queries
- **Caching analysis** - Ensures proper cache configuration
- **Optimization recommendations** - Actionable performance improvements
- **Production readiness** - Validates deployment configurations

### Flexible Deployment

**Three Ways to Run:**

1. **Manual Analysis** - Run on-demand via Artisan command
   ```bash
   php artisan shield:analyze
   ```

2. **Scheduled Analysis** - Automatic daily/weekly scans
   ```php
   Schedule::command('shield:analyze')->daily();
   ```

3. **CI/CD Integration** - Automated checks on every commit
   ```yaml
   # GitHub Actions
   - run: php artisan shield:analyze --format=json
   ```

### Beautiful Reporting

- **Console output** - Color-coded, formatted results in terminal
- **JSON export** - Machine-readable results for CI/CD automation
- **Detailed recommendations** - Step-by-step fix instructions with code examples
- **Platform dashboard** - Shareable reports, historical trends, and charts via [shieldci.com](https://shieldci.com)

## How It Works

### 1. Install the free Package
```bash
composer require shieldci/laravel
```

For all 155 analyzers, see the [Pro installation guide](/getting-started/installation#pro-package).

### 2. Configure
```bash
php artisan vendor:publish --tag=shieldci-config
```

### 3. Analyze
```bash
php artisan shield:analyze
```

### 4. Fix Issues
ShieldCI provides:
- Detailed descriptions of each issue
- Severity ratings (Critical, High, Medium, Low)
- Code examples showing the problem
- Step-by-step fix instructions
- Links to documentation

### 5. Track Progress

**Package features:**
- **Baseline support** - Compare runs over time to track improvement
- **CI/CD gates** - Fail builds automatically on critical or high issues

**Platform features** ([shieldci.com](https://shieldci.com)):
- **Historical trends** - Visualise quality metrics evolving across deployments
- **Team dashboards** - Shared visibility across your team (Pro)

## Privacy & Security

**Analysis Runs on Your Infrastructure**

ShieldCI performs all analysis locally:
- ✅ Nothing is reported to the ShieldCI platform unless you turn it on
- ✅ Network requests during analysis are limited to dependency checks and checks of your own app and its services
- ✅ Results stay local by default

If you turn on reporting to the ShieldCI platform (for example, with `--report` or `SHIELDCI_SEND_TO_API=true`), each report includes findings, file paths, line numbers, code snippets around flagged lines, the issues you have suppressed, your app's name and URL, environment and version details, Git and CI details, and your analysis settings. If a run cannot complete (for example, because of invalid options or a crash), the reason and error message are sent in place of the report, with your app, environment, version, Git, and CI details. Your full source tree is not uploaded. Before sending, the package replaces recognized secret values, such as passwords, API keys, and tokens, with `***`. Set `SHIELDCI_SHOW_CODE_SNIPPETS=false` to leave code snippets out. Separately from reporting, dependency checks send the names and versions of the packages in your lock files to vulnerability databases and your package manager's registry, and Composer dry runs can contact your Composer repositories, which can receive your package names. ShieldCI's own package repository, used by ShieldCI Pro, is asked only about the ShieldCI Pro package. To stop this, add `vulnerable-dependencies`, `frontend-vulnerable-dependencies`, `stable-dependencies`, `up-to-date-dependencies`, and `dev-dependencies-production` to `disabled_analyzers` in `config/shieldci.php`. See the [privacy policy](https://shieldci.com/privacy).

## Package Structure

### Free Package (Open Source)
- **73 analyzers** - Core security (22), performance (18), reliability (13), code quality (5), best practices (15)
- **Local analysis** - Run anywhere via Artisan command
- **JSON/Console reporting** - Export and view results
- **CI/CD integration** - GitHub, GitLab, Bitbucket
- **Community support** - GitHub issues and discussions

### Pro Package (Commercial)
- **+82 analyzers** — Advanced security (+45), performance (+15), reliability (+15), code quality (+3), best practices (+4)
- **Team collaboration** — Multi-user dashboards
- **Historical trends** — Track quality over time
- **Priority support** — 48-hour response

## Laravel Version Support

ShieldCI supports all modern Laravel versions:

| Laravel Version | Support Status | PHP Version |
|-----------------|----------------|-------------|
| Laravel 13.x    | ✅ Fully Supported | PHP 8.3+    |
| Laravel 12.x    | ✅ Fully Supported | PHP 8.2+    |
| Laravel 11.x    | ✅ Fully Supported | PHP 8.2+    |
| Laravel 10.x    | ✅ Fully Supported | PHP 8.1+    |
| Laravel 9.x     | ✅ Fully Supported | PHP 8.1+    |

## Use Cases

### Solo Developers
- Quick security audits before deployment
- Performance optimization guidance
- Learning Laravel best practices
- Maintaining code quality across projects

### Development Agencies
- Client project auditing
- Pre-deployment checklists
- Code review automation
- Quality assurance standardization

### Enterprise Teams
- Security compliance verification
- Multi-application monitoring
- Team collaboration and reporting
- Custom policy enforcement

## Getting Started

Ready to improve your Laravel application's security and quality?

1. [Installation Guide](/getting-started/installation) - Get ShieldCI up and running
2. [Configuration](/getting-started/configuration) - Customize analyzers for your needs
3. [First Analysis](/getting-started/first-analysis) - Run your first security scan

## Community & Support

- **GitHub** - github.com/shieldci/laravel

## Comparison

### vs PHPStan/Larastan
- ✅ Laravel-specific checks (not just type safety)
- ✅ Security scanning
- ✅ Performance analysis
- ✅ Deployment readiness
- ✅ Best practice enforcement

### vs Generic Security Scanners
- ✅ Laravel framework knowledge
- ✅ Context-aware analysis
- ✅ Fewer false positives
- ✅ Actionable recommendations
- ✅ Performance + security
