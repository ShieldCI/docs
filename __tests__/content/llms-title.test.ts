import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

// vitepress-plugin-llms titles llms.txt with the homepage hero name unless it is
// given a title. The hero name carries HTML for the brand styling, which would
// otherwise reach llms.txt as "# Shield<span class="accent">CI</span>".
// The config can't be imported in tests (plugin side effects), so read its text.

const ROOT = path.resolve(__dirname, '../..')
const config = fs.readFileSync(path.join(ROOT, '.vitepress/config.ts'), 'utf-8')
const heroName = matter(fs.readFileSync(path.join(ROOT, 'docs/index.md'), 'utf-8')).data.hero?.name as string

describe('llms.txt title', () => {
    it('is needed because the hero name carries HTML', () => {
        expect(heroName).toMatch(/<[^>]+>/)
    })

    it('passes a plain-text title to the llms plugin', () => {
        const pluginCall = config.match(/llmstxt\(\{([^)]*)\}\)/)?.[1]
        expect(pluginCall).toBeDefined()
        expect(pluginCall).toMatch(/\btitle: siteTitle\b/)
    })

    it('uses the same plain-text name as the site title', () => {
        const siteTitle = config.match(/const siteTitle = '([^']+)'/)?.[1]
        expect(siteTitle).toBe('ShieldCI')
        expect(siteTitle).toBe(heroName.replace(/<[^>]+>/g, ''))
        expect(config).toMatch(/^\s+title: siteTitle,$/m)
    })
})
