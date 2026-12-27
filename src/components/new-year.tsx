import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/accessible-text';
import { ANO_NOVO, isNewYearSeason, newYearMidnight, newYearNumber } from '@/constants/seasons';
import { BrandFonts, Palette, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SILVER = '#C9CFD8';
// A chave muda a cada ano: quem fechou a faixa no ano passado volta a ver.
const bannerKey = () => `sibb.anonovo.${newYearNumber()}.banner-dismissed`;

// Pílula prata "✦ 2027" com texto navy.
export function NewYearSeal() {
  const ano = newYearNumber();
  return (
    <View style={styles.seal} accessibilityLabel={`Ano Novo ${ano}`}>
      <Text style={styles.sealStar}>✦</Text>
      <Text style={styles.sealWord}>{String(ano)}</Text>
    </View>
  );
}

function countdownText(now: number) {
  const left = newYearMidnight().getTime() - now;
  if (left <= 0) return null;
  const s = Math.floor(left / 1000);
  const days = Math.floor(s / 86400);
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return days > 0 ? `faltam ${days} ${days === 1 ? 'dia' : 'dias'} e ${clock}` : `faltam ${clock}`;
}

// Faixa discreta acima da lista de livros: tema do ano, contagem regressiva e
// Mini Vigília. Pode ser fechada; a escolha fica salva no aparelho (até o próximo ano).
export function NewYearBanner() {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isNewYearSeason()) return;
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

  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      globalThis.localStorage.setItem(bannerKey(), '1');
    } catch {
      // Sem armazenamento: some só nesta sessão.
    }
  };

  const ano = newYearNumber();
  const countdown = countdownText(now);
  const vigil = now < ANO_NOVO.vigiliaFim.getTime();

  return (
    <View style={[styles.banner, { backgroundColor: theme.navBackground }]}>
      <View style={styles.bannerTextWrap}>
        <Text style={styles.bannerText}>
          <Text style={styles.bannerSilver}>{countdown ? `✦ ${ano}: ${ANO_NOVO.tema}` : `✦ Feliz ${ano}!`}</Text>
          {countdown ? ` · ${countdown}` : ` · ${ANO_NOVO.tema}`}
        </Text>
        {vigil ? <Text style={styles.bannerSmall}>{ANO_NOVO.vigiliaTexto}</Text> : null}
      </View>
      <Pressable onPress={dismiss} style={styles.bannerClose} accessibilityLabel="Fechar aviso de Ano Novo" hitSlop={8}>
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
  bannerSmall: { color: Palette.mutedOnDark, fontSize: 12, lineHeight: 16, marginTop: 2 },
  bannerClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  bannerCloseText: { color: Palette.mutedOnDark, fontSize: 16 },
});
