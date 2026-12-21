import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

// Stand-in for the default theme's home layout, exposing two of its slots
vi.mock('vitepress/dist/client/theme-default/components/VPHome.vue', () => ({
  default: defineComponent({
    name: 'VPHome',
    setup: (_, { slots }) => () =>
      h('div', { class: 'VPHome' }, [slots['home-hero-after']?.(), slots['home-features-after']?.()]),
  }),
}))

import HomeLayout from '../../.vitepress/theme/components/HomeLayout.vue'

describe('HomeLayout', () => {
  it('wraps the default home layout in a single main landmark', () => {
    const wrapper = mount(HomeLayout)

    expect(wrapper.element.tagName).toBe('MAIN')
    expect(wrapper.findAll('main')).toHaveLength(1)
    expect(wrapper.find('main > .VPHome').exists()).toBe(true)
  })

  it('forwards slots to the default home layout', () => {
    const wrapper = mount(HomeLayout, {
      slots: {
        'home-hero-after': '<p class="hero-after" />',
        'home-features-after': '<p class="features-after" />',
      },
    })

    expect(wrapper.find('.VPHome > .hero-after').exists()).toBe(true)
    expect(wrapper.find('.VPHome > .features-after').exists()).toBe(true)
  })
})
