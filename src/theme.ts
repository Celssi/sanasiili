import { createSystem, defaultConfig } from '@chakra-ui/react';

/** Light and dark value for one semantic token. */
const pair = (light: string, dark: string) => ({
  value: { _light: light, _dark: dark },
});

export const system = createSystem(defaultConfig, {
  globalCss: {
    html: {
      colorScheme: 'light',
    },
    'html.dark': {
      colorScheme: 'dark',
    },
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
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: pair('#faf6ee', '#17120d'),
          canvas: pair('#faf6ee', '#17120d'),
          subtle: pair('#f4eee3', '#1f1913'),
          muted: pair('#efe7da', '#2a2219'),
          emphasized: pair('#e6dccc', '#352b20'),
          panel: pair('#fffdf9', '#221b14'),
          accent: pair('#fff3e6', '#2e2115'),
          glass: pair('rgba(250, 246, 238, 0.9)', 'rgba(23, 18, 13, 0.88)'),
        },
        fg: {
          DEFAULT: pair('#24180f', '#f3ece2'),
          muted: pair('#6b5d50', '#b8a898'),
          subtle: pair('#9a8b7c', '#857565'),
        },
        border: {
          DEFAULT: pair('#ebe2d4', '#3a2f24'),
          muted: pair('#f1eadf', '#2c241b'),
          emphasized: pair('#dccfbd', '#4a3d2f'),
        },
        orange: {
          solid: pair('{colors.orange.800}', '{colors.orange.400}'),
          contrast: pair('white', '#1f1206'),
          fg: pair('{colors.orange.900}', '{colors.orange.300}'),
          muted: pair('#fde3c8', '#4a2c12'),
          subtle: pair('#fff3e6', '#33210f'),
          emphasized: pair('{colors.orange.300}', '{colors.orange.700}'),
          focusRing: pair('{colors.orange.800}', '{colors.orange.400}'),
        },
      },
      shadows: {
        card: pair(
          '0 1px 2px rgba(60, 40, 20, 0.04), 0 4px 16px rgba(60, 40, 20, 0.05)',
          '0 1px 2px rgba(0, 0, 0, 0.3), 0 4px 16px rgba(0, 0, 0, 0.25)',
        ),
        raised: pair(
          '0 2px 4px rgba(60, 40, 20, 0.05), 0 12px 32px rgba(60, 40, 20, 0.09)',
          '0 2px 4px rgba(0, 0, 0, 0.35), 0 12px 32px rgba(0, 0, 0, 0.4)',
        ),
      },
    },
  },
});
