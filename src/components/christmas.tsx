import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/accessible-text';
import { NATAL, isChristmasServiceAhead, isChristmasSeason } from '@/constants/seasons';
import { BrandFonts, Palette, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SILVER = '#C9CFD8';
// A chave muda a cada ano: quem fechou a faixa no ano passado volta a ver.
const bannerKey = () => `sibb.natal.${new Date().getFullYear()}.banner-dismissed`;

// Pílula prata "✦ NATAL" com texto navy.
export function ChristmasSeal() {
  return (
    <View style={styles.seal} accessibilityLabel="Natal">
      <Text style={styles.sealStar}>✦</Text>
      <Text style={styles.sealWord}>NATAL</Text>
    </View>
  );
}

// Faixa discreta acima da lista de livros. Pode ser fechada; a escolha fica
// salva no aparelho (até o próximo Natal).
export function ChristmasBanner() {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isChristmasSeason()) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        setVisible(globalThis.localStorage.getItem(bannerKey()) !== '1');
      } catch {
        setVisible(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      globalThis.localStorage.setItem(bannerKey(), '1');
    } catch {
      // Sem armazenamento: some só nesta sessão.
    }
  };

  return (
    <View style={[styles.banner, { backgroundColor: theme.navBackground }]}>
      <View style={styles.bannerTextWrap}>
        <Text style={styles.bannerText}>
          <Text style={styles.bannerSilver}>✦ Feliz Natal!</Text>
          {isChristmasServiceAhead() ? ` · ${NATAL.cultoTexto}` : ' · O amor que veio ao mundo'}
        </Text>
      </View>
      <Pressable onPress={dismiss} style={styles.bannerClose} accessibilityLabel="Fechar aviso de Natal" hitSlop={8}>
        <Text style={styles.bannerCloseText}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  seal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'center',
    backgroundColor: SILVER,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  sealStar: { fontSize: 12, color: Palette.navy800 },
  sealWord: { fontFamily: BrandFonts.display, fontSize: 11, letterSpacing: 1.6, color: Palette.navy800 },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.pill,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    minHeight: 48,
  },
  bannerTextWrap: { flex: 1, paddingVertical: Spacing.two },
  bannerText: { color: Palette.textOnDark, fontSize: 13, lineHeight: 18 },
  bannerSilver: { color: SILVER, fontFamily: BrandFonts.title },
  bannerClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  bannerCloseText: { color: Palette.mutedOnDark, fontSize: 16 },
});
