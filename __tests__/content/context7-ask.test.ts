import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
    CONTEXT7_ASK_ENDPOINT,
    addContext7AskToBuild,
    addSearchToLlmsFullTxt,
    addSearchToMarkdownPage,
    headersFile,
    hiddenNote,
    injectHiddenNote,
    linkHeader,
    llmsSearchSection,
    llmsTxtTemplate,
    pageSearchSection,
    verificationMeta,
} from '../../.vitepress/context7'

const SITE = 'https://docs.shieldci.com'
const SEARCH_LINE = `This site has a search endpoint: ${CONTEXT7_ASK_ENDPOINT}&query=<URL-encoded question>. It returns documentation that answers the question, with a source link for each part. No API key is needed. If nothing matches, it says so.`

describe('Context7 Ask strings', () => {
    it('derives the verification tag from the endpoint', () => {
        expect(verificationMeta).toEqual(['meta', { name: 'context7-site-verification', content: 'ask_bf71eff9d6c559eeeb4f6bf4' }])
    })

    it('builds the llms.txt Search section', () => {
        expect(llmsSearchSection).toBe(`## Search\n\n${SEARCH_LINE}\n`)
    })

    it('builds the per-page Search section with the page index first', () => {
        expect(pageSearchSection(SITE)).toBe(
            `## Search\n\nPage index: ${SITE}/llms.txt. Add .md to any page URL for its Markdown.\n\n${SEARCH_LINE}\n`,
        )
    })

    it('builds the Link header', () => {
        expect(linkHeader('docs.shieldci.com')).toBe(
            `<${CONTEXT7_ASK_ENDPOINT}>; rel="search"; type="text/plain"; title="Search docs.shieldci.com"`,
        )
        expect(headersFile('docs.shieldci.com')).toBe(`/*\n  Link: ${linkHeader('docs.shieldci.com')}\n`)
    })

    it('puts the Search section between the summary and the table of contents of llms.txt', () => {
        const summary = llmsTxtTemplate.indexOf('{details}')
        const search = llmsTxtTemplate.indexOf(llmsSearchSection)
        const toc = llmsTxtTemplate.indexOf('## Table of Contents')
        expect(summary).toBeGreaterThan(-1)
        expect(search).toBeGreaterThan(summary)
        expect(toc).toBeGreaterThan(search)
        expect(llmsTxtTemplate).toMatch(/^# \{title\}\n\n\{description\}\n\n\{details\}\n\n/)
        expect(llmsTxtTemplate).toMatch(/\{toc\}$/)
    })
})

describe('hidden note', () => {
    const note = hiddenNote(SITE)

    it('keeps the data-context7-ask attribute and hides from people and screen readers', () => {
        expect(note).toMatch(/^<blockquote data-context7-ask="true" aria-hidden="true" class="visually-hidden">/)
        expect(note).toMatch(/<\/blockquote>$/)
    })

    it('leads with the page index, then the escaped search line', () => {
        const index = note.indexOf(`<p>Page index: ${SITE}/llms.txt. Add .md to any page URL for its Markdown.</p>`)
        const search = note.indexOf(
            `<p>This site has a search endpoint: https://context7.com/api/v2/ask?siteKey=ask_bf71eff9d6c559eeeb4f6bf4&amp;query=&lt;URL-encoded question&gt;.`,
        )
        expect(note).toContain('<h2>Search</h2>')
        expect(index).toBeGreaterThan(-1)
        expect(search).toBeGreaterThan(index)
    })

    it('goes right after the opening <body> tag, once', () => {
        const html = '<html><head></head><body class="x"><div id="app"></div></body></html>'
        const once = injectHiddenNote(html, SITE)
        expect(once).toBe(`<html><head></head><body class="x">${note}<div id="app"></div></body></html>`)
        expect(injectHiddenNote(once, SITE)).toBe(once)
    })
})

describe('Search sections in Markdown output', () => {
    it('leads llms-full.txt with the Search section, once', () => {
        const once = addSearchToLlmsFullTxt('---\nurl: /a.md\n---\n\n# A\n')
        expect(once).toBe(`${llmsSearchSection}\n---\nurl: /a.md\n---\n\n# A\n`)
        expect(addSearchToLlmsFullTxt(once)).toBe(once)
    })

    it('puts the Search section after the frontmatter and above the title, once', () => {
        const once = addSearchToMarkdownPage('---\nurl: /a.md\n---\n\n# A\n\nBody\n', SITE)
        expect(once).toBe(`---\nurl: /a.md\n---\n\n${pageSearchSection(SITE)}\n# A\n\nBody\n`)
        expect(addSearchToMarkdownPage(once, SITE)).toBe(once)
    })

    it('handles a page with no frontmatter', () => {
        expect(addSearchToMarkdownPage('# A\n', SITE)).toBe(`${pageSearchSection(SITE)}\n# A\n`)
    })
})

describe('addContext7AskToBuild', () => {
    let outDir: string
    const write = (rel: string, text: string) => {
        fs.mkdirSync(path.dirname(path.join(outDir, rel)), { recursive: true })
        fs.writeFileSync(path.join(outDir, rel), text)
    }
    const read = (rel: string) => fs.readFileSync(path.join(outDir, rel), 'utf-8')

    beforeEach(() => {
        outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'context7-ask-'))
    })
    afterEach(() => {
        fs.rmSync(outDir, { recursive: true, force: true })
    })

    it('adds the Search section to llms-full.txt and every .md file, and writes _headers', () => {
        write('llms-full.txt', '# A\n')
        write('a.md', '---\nurl: /a.md\n---\n\n# A\n')
        write('guide/b.md', '---\nurl: /guide/b.md\n---\n\n# B\n')
        write('guide/b.html', '<body></body>')

        addContext7AskToBuild(outDir, SITE)

        expect(read('llms-full.txt')).toBe(addSearchToLlmsFullTxt('# A\n'))
        expect(read('a.md')).toContain(pageSearchSection(SITE))
        expect(read('guide/b.md')).toContain(pageSearchSection(SITE))
        expect(read('guide/b.html')).toBe('<body></body>')
        expect(read('_headers')).toBe(headersFile('docs.shieldci.com'))
    })

    it('works without llms-full.txt', () => {
        addContext7AskToBuild(outDir, SITE)
        expect(fs.existsSync(path.join(outDir, 'llms-full.txt'))).toBe(false)
        expect(read('_headers')).toBe(headersFile('docs.shieldci.com'))
    })

    it('refuses to overwrite an existing _headers file', () => {
        write('_headers', '/*\n  X-Frame-Options: DENY\n')
        expect(() => addContext7AskToBuild(outDir, SITE)).toThrow(/_headers already exists/)
        expect(read('_headers')).toBe('/*\n  X-Frame-Options: DENY\n')
    })
})
