import { createSystem, defaultConfig } from '@chakra-ui/react';

export const system = createSystem(defaultConfig, {
  globalCss: {
    body: {
      bg: 'bg.canvas',
      color: 'fg',
    },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: `var(--font-geist-sans), system-ui, sans-serif` },
        body: { value: `var(--font-geist-sans), system-ui, sans-serif` },
        mono: { value: `var(--font-geist-mono), ui-monospace, monospace` },
      },
      colors: {
        bg: {
          canvas: { value: '#faf6ee' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '#faf6ee' },
          subtle: { value: '#f4eee3' },
          panel: { value: '#fffdf9' },
          accent: { value: '#fff3e6' },
        },
        fg: {
          DEFAULT: { value: '#24180f' },
          muted: { value: '#6b5d50' },
          subtle: { value: '#9a8b7c' },
        },
        border: {
          DEFAULT: { value: '#ebe2d4' },
          muted: { value: '#f1eadf' },
          emphasized: { value: '#dccfbd' },
        },
        orange: {
          solid: { value: '{colors.orange.800}' },
          fg: { value: '{colors.orange.900}' },
          muted: { value: '#fde3c8' },
          subtle: { value: '#fff3e6' },
          focusRing: { value: '{colors.orange.800}' },
        },
      },
      shadows: {
        card: {
          value:
            '0 1px 2px rgba(60, 40, 20, 0.04), 0 4px 16px rgba(60, 40, 20, 0.05)',
        },
        raised: {
          value:
            '0 2px 4px rgba(60, 40, 20, 0.05), 0 12px 32px rgba(60, 40, 20, 0.09)',
        },
      },
    },
  },
});
