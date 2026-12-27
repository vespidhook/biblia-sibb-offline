import { router, Slot, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/accessible-text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBannerAd } from '@/components/banner-ad';
import { ThemeToggleButton } from '@/components/theme-toggle-button';
import { BrandFonts, MaxContentWidth, Palette, Radii, Spacing, type ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type NavItem = {
  label: string;
  icon: string;
  route: '/' | '/bible' | '/explore' | '/progress';
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Progresso', icon: '✓', route: '/progress' },
  { label: 'Início', icon: '🏠', route: '/' },
  { label: 'Bíblia', icon: '📖', route: '/bible' },
  { label: 'Cantor', icon: '🎵', route: '/explore' },
];

export default function AppTabs() {
  const pathname = usePathname();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [barHeight, setBarHeight] = useState(0);
  const styles = buildStyles(theme, insets.bottom);

  const visibleItems = NAV_ITEMS.filter((item) => item.route !== pathname);

  return (
    <View style={styles.container}>
      <Slot />
      <View style={styles.navWrap} onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        <AppBannerAd />
        <View style={styles.navBar}>
          {visibleItems.map((item) => (
            <Pressable
              key={item.route}
              style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
              onPress={() => router.replace(item.route)}>
              <Text style={styles.navIcon}>{item.icon}</Text>
              <Text style={styles.navLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ThemeToggleButton bottom={barHeight + Spacing.three} />
    </View>
  );
}

function buildStyles(
  theme: ThemeColors,
  bottomInset: number,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    navWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      paddingBottom: Math.max(bottomInset, Spacing.two),
      paddingTop: Spacing.two,
      backgroundColor: theme.background,
      borderTopWidth: 1,
      borderTopColor: theme.backgroundSelected,
    },
    // Barra navy nos dois temas (guia, seção 4). O banner fica acima, sobre
    // o fundo do tema, na mesma posição e tamanho de antes.
    navBar: {
      width: '100%',
      maxWidth: MaxContentWidth,
      flexDirection: 'row',
      gap: Spacing.one,
      padding: Spacing.one,
      borderRadius: Radii.card,
      backgroundColor: theme.navBackground,
    },
    navButton: {
      flex: 1,
      minHeight: 54,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.half,
    },
    navButtonPressed: {
      backgroundColor: `${Palette.gold500}29`,
    },
    navIcon: {
      fontSize: 20,
      lineHeight: 24,
    },
    navLabel: {
      color: theme.navInactive,
      fontSize: 12,
      lineHeight: 16,
      fontFamily: BrandFonts.title,
    },
  });
}
