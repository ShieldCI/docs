import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

// context7.json tells Context7 what to index for /shieldci/docs (claimed through
// the Context7 GitHub App). Context7 reads it from the default branch, so a broken
// file only shows up after merge, as a setting Context7 silently skips or a
// refresh that indexes the wrong pages.

const ROOT = path.resolve(__dirname, '../..')
const DOCS_DIR = path.join(ROOT, 'docs')

const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'context7.json'), 'utf-8')) as Record<string, unknown>
const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/context7.yml'), 'utf-8')

const strings = (key: string): string[] => {
  const value = config[key]
  expect(Array.isArray(value), `${key} is an array`).toBe(true)
  return value as string[]
}

/** Recursively collect every file name under a directory. */
function fileNames(dir: string): Set<string> {
  const names = new Set<string>()
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const name of fileNames(path.join(dir, entry.name))) names.add(name)
    } else {
      names.add(entry.name)
    }
  }
  return names
}

// Keys the Context7 schema (https://context7.com/schema/context7.json) allows.
// Context7 silently skips an unknown or invalid field (reported only in the
// library logs) and applies the rest, so an unlisted key would quietly do nothing.
const SCHEMA_KEYS = [
  '$schema', 'projectTitle', 'description', 'branch', 'folders', 'excludeFolders', 'excludeFiles',
  'includeExtensions', 'rules', 'previousVersions', 'disallow', 'redirect', 'url', 'public_key',
]

describe('context7.json', () => {
  it('uses only keys the Context7 schema allows', () => {
    for (const key of Object.keys(config)) expect(SCHEMA_KEYS).toContain(key)
  })

  it('keeps the title and description within the schema limits', () => {
    expect(config.projectTitle).toBeTypeOf('string')
    expect((config.projectTitle as string).length).toBeGreaterThan(0)
    expect((config.projectTitle as string).length).toBeLessThanOrEqual(100)
    expect(config.description).toBeTypeOf('string')
    expect((config.description as string).length).toBeGreaterThanOrEqual(10)
    expect((config.description as string).length).toBeLessThanOrEqual(500)
  })

  it('states the same analyzer count as the homepage', () => {
    const home = matter(fs.readFileSync(path.join(DOCS_DIR, 'index.md'), 'utf-8')).data
    // The first number of two or more digits: "N+1 queries" precedes the count on the homepage.
    const count = (text: string) => text.match(/\b(\d{2,})\b/)?.[1]
    expect(count(home.description as string)).toBeDefined()
    expect(count(config.description as string)).toBe(count(home.description as string))
  })

  it('indexes only folders that exist', () => {
    const folders = strings('folders')
    expect(folders).toEqual(['docs'])
    for (const folder of [...folders, ...strings('excludeFolders')]) {
      expect(fs.statSync(path.join(ROOT, folder)).isDirectory(), folder).toBe(true)
    }
  })

  it('lists contributing.md and README.md in excludeFiles', () => {
    expect(strings('excludeFiles')).toEqual(expect.arrayContaining(['contributing.md', 'README.md']))
  })

  it('excludes files by bare name, each of which exists under docs/', () => {
    const present = fileNames(DOCS_DIR)
    for (const name of strings('excludeFiles')) {
      expect(name, 'Context7 matches file names, not paths').not.toMatch(/[/\\]/)
      expect(present.has(name), name).toBe(true)
    }
  })

  it('carries no claim key, since the library was claimed through the GitHub App', () => {
    expect(config).not.toHaveProperty('url')
    expect(config).not.toHaveProperty('public_key')
  })
})

describe('Context7 refresh workflow', () => {
  it('refreshes the claimed library by its Context7 ID', () => {
    // Pin the ID Context7 lists the library under, rather than rely on how it
    // matches the case of ${{ github.repository }} (ShieldCI/docs).
    expect(workflow.match(/LIBRARY_NAME:\s*(\S+)/)?.[1]).toBe('/shieldci/docs')
  })

  it('runs on release and by hand, not on push', () => {
    expect(workflow).toMatch(/release:\s*\n\s*types: \[published\]/)
    expect(workflow).toMatch(/workflow_dispatch:/)
    expect(workflow).not.toMatch(/^\s*push:/m)
  })
})
