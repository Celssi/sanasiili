'use client';

import { Box, Menu } from '@chakra-ui/react';
import { LuMonitor, LuMoon, LuSun } from 'react-icons/lu';
import { useTheme } from 'next-themes';

const THEME_OPTIONS = [
  { value: 'light', label: 'Vaalea', icon: <LuSun /> },
  { value: 'dark', label: 'Tumma', icon: <LuMoon /> },
  { value: 'system', label: 'Laitteen mukaan', icon: <LuMonitor /> },
] as const;

export function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  return (
    <Menu.ItemGroup>
      <Menu.ItemGroupLabel fontSize="xs" color="fg.muted" fontWeight="normal">
        Teema
      </Menu.ItemGroupLabel>
      <Menu.RadioItemGroup
        value={theme ?? 'system'}
        onValueChange={details => setTheme(details.value)}
      >
        {THEME_OPTIONS.map(option => (
          <Menu.RadioItem
            key={option.value}
            value={option.value}
            borderRadius="lg"
            cursor="pointer"
          >
            {option.icon}
            <Box flex="1">{option.label}</Box>
            <Menu.ItemIndicator />
          </Menu.RadioItem>
        ))}
      </Menu.RadioItemGroup>
    </Menu.ItemGroup>
  );
}
