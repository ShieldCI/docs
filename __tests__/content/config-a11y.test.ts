import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// The config can't be imported in tests (Tailwind/plugin side effects), so check the raw text
const root = resolve(__dirname, '../..')
const config = readFileSync(resolve(root, '.vitepress/config.ts'), 'utf-8')

describe('config accessibility and layout-stability settings', () => {
  it.each(['light: { src: \'/logo.svg\'', 'dark: { src: \'/logo-dark.svg\''])(
    'gives the navbar logo explicit dimensions (%s)',
    (logo) => {
      expect(config).toContain(`${logo}, width: 140, height: 40 }`)
    },
  )

  it('includes the visible shortcut key in the search button label', () => {
    expect(config).toContain("buttonText: 'Search ', buttonAriaLabel: 'Search K'")
  })

  it('aliases an import that VitePress still uses for the home layout', () => {
    expect(config).toContain(String.raw`find: /^\.\/VPHome\.vue$/`)

    // Fails if a VitePress upgrade moves the import, which would silently drop <main>
    const vpContent = readFileSync(
      resolve(root, 'node_modules/vitepress/dist/client/theme-default/components/VPContent.vue'),
      'utf-8',
    )
    expect(vpContent).toContain("from './VPHome.vue'")
  })
})
