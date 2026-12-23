import fs from 'node:fs'
import path from 'node:path'
import type { HeadConfig } from 'vitepress'

// Context7 Ask: proves to Context7 that docs.shieldci.com is ours and points AI
// agents at a search endpoint. Every string the site emits for it is built from
// the endpoint below, so changing the site key is a one-line change.
//
// None of it is visible to people: a <head> meta tag, a visually hidden note
// outside the Vue app, a Search section in llms.txt, llms-full.txt and the
// per-page .md files, and a Link response header.

export const CONTEXT7_ASK_ENDPOINT = 'https://context7.com/api/v2/ask?siteKey=ask_bf71eff9d6c559eeeb4f6bf4'

const siteKey = new URL(CONTEXT7_ASK_ENDPOINT).searchParams.get('siteKey') as string

/** `<meta name="context7-site-verification">`, which Context7 checks to verify the site. */
export const verificationMeta: HeadConfig = ['meta', { name: 'context7-site-verification', content: siteKey }]

const searchSentence = (query: string) =>
    `This site has a search endpoint: ${CONTEXT7_ASK_ENDPOINT}${query}. It returns documentation that answers the question, with a source link for each part. No API key is needed. If nothing matches, it says so.`

const pageIndexSentence = (siteUrl: string) =>
    `Page index: ${siteUrl}/llms.txt. Add .md to any page URL for its Markdown.`

/** The Search section for llms.txt and llms-full.txt. */
export const llmsSearchSection = `## Search\n\n${searchSentence('&query=<URL-encoded question>')}\n`

/** The Search section for the top of each per-page .md file. */
export const pageSearchSection = (siteUrl: string) =>
    `## Search\n\n${pageIndexSentence(siteUrl)}\n\n${searchSentence('&query=<URL-encoded question>')}\n`

/**
 * The hidden note for the top of <body>. It sits outside VitePress's #app, so
 * it is plain server-rendered HTML that hydration never touches.
 * `visually-hidden` is VitePress's own class (theme-default/styles/utils.css).
 */
export const hiddenNote = (siteUrl: string) =>
    `<blockquote data-context7-ask="true" aria-hidden="true" class="visually-hidden">` +
    `<h2>Search</h2>` +
    `<p>${escapeHtml(pageIndexSentence(siteUrl))}</p>` +
    `<p>${escapeHtml(searchSentence('&query=<URL-encoded question>'))}</p>` +
    `</blockquote>`

/** Value of the `Link` response header that advertises the endpoint. */
export const linkHeader = (host: string) =>
    `<${CONTEXT7_ASK_ENDPOINT}>; rel="search"; type="text/plain"; title="Search ${host}"`

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Puts the hidden note right after the opening <body> tag. */
export function injectHiddenNote(html: string, siteUrl: string): string {
    if (html.includes('data-context7-ask=')) return html
    return html.replace(/<body[^>]*>/, (body) => `${body}${hiddenNote(siteUrl)}`)
}

/** Puts the Search section after llms.txt's title and summary, before the table of contents. */
export const llmsTxtTemplate = `\
# {title}

{description}

{details}

${llmsSearchSection}
## Table of Contents

{toc}`

/** llms-full.txt has no title or summary, so the Search section leads the file. */
export function addSearchToLlmsFullTxt(text: string): string {
    if (text.startsWith(llmsSearchSection)) return text
    return `${llmsSearchSection}\n${text}`
}

/** Puts the Search section above the title of a per-page .md file, after its frontmatter. */
export function addSearchToMarkdownPage(text: string, siteUrl: string): string {
    const section = pageSearchSection(siteUrl)
    const frontmatter = text.match(/^---\n[\s\S]*?\n---\n+/)?.[0] ?? ''
    const body = text.slice(frontmatter.length)
    if (body.startsWith(section)) return text
    return `${frontmatter}${section}\n${body}`
}

/** Cloudflare Pages `_headers` rule that sends the Link header on every response. */
export const headersFile = (host: string) => `/*\n  Link: ${linkHeader(host)}\n`

function markdownFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) return markdownFiles(full)
        return entry.name.endsWith('.md') ? [full] : []
    })
}

/**
 * Runs from VitePress's buildEnd, after vitepress-plugin-llms has written
 * llms-full.txt and the per-page .md files (it has no template for either).
 */
export function addContext7AskToBuild(outDir: string, siteUrl: string): void {
    const llmsFull = path.join(outDir, 'llms-full.txt')
    if (fs.existsSync(llmsFull)) {
        fs.writeFileSync(llmsFull, addSearchToLlmsFullTxt(fs.readFileSync(llmsFull, 'utf-8')))
    }
    for (const file of markdownFiles(outDir)) {
        fs.writeFileSync(file, addSearchToMarkdownPage(fs.readFileSync(file, 'utf-8'), siteUrl))
    }
    const headers = path.join(outDir, '_headers')
    if (fs.existsSync(headers)) {
        throw new Error('_headers already exists in the build output; merge the Context7 Link rule into it')
    }
    fs.writeFileSync(headers, headersFile(new URL(siteUrl).host))
}
