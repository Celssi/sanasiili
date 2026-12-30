'use client';

import { ThemeProvider, useTheme } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';

export type ColorModeProviderProps = ThemeProviderProps;

export function ColorModeProvider(props: ColorModeProviderProps) {
  return <ThemeProvider attribute='class' disableTransitionOnChange {...props} />;
}

type ColorMode = 'light' | 'dark';

// oxlint-disable-next-line react/only-export-components -- color mode hook is tied to ColorModeProvider
export function useColorModeValue<T>(light: T, dark: T) {
  const { resolvedTheme, forcedTheme } = useTheme();
  const colorMode = (forcedTheme || resolvedTheme) as ColorMode;
  return colorMode === 'dark' ? dark : light;
}
