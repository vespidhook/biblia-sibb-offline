import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChapterReadControl } from '@/components/chapter-read-control';
import { useReadingProgress } from '@/contexts/reading-progress';
import { BIBLE_BOOKS, chapterKey } from '@/utils/reading-progress';
import {
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput } from '@/components/accessible-text';
import { TextSizeControls } from '@/components/text-size-controls';

import { SHARE_FOOTER } from '@/constants/share';
import { Radii, BrandFonts, BottomTabInset, MaxContentWidth, Spacing, type ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Anniversary69Banner, ThemeVerseCard } from '@/components/anniversary-69';
import { ChristmasBanner } from '@/components/christmas';
import { NewYearBanner } from '@/components/new-year';
import { THEME_VERSE } from '@/constants/anniversary';
import { ANO_NOVO_VERSE, NATAL_VERSE, getSeason } from '@/constants/seasons';
import aaBible from '../../assets/jsons/biblia/aa.json';
import acfBible from '../../assets/jsons/biblia/acf.json';
import nviBible from '../../assets/jsons/biblia/nvi.json';

type BibleBook = {
  abbrev: string;
  name: string;
  chapters: string[][];
};

type BibleVersionKey = 'aa' | 'acf' | 'nvi';
type TestamentKey = 'old' | 'new';
type Step = 'testament' | 'book' | 'chapter' | 'reader';

type SearchResult = {
  bookIndex: number;
  chapterIndex: number;
  verseIndex: number;
  text: string;
};

const BIBLE_DATA: Record<BibleVersionKey, BibleBook[]> = {
  aa: aaBible as BibleBook[],
  acf: acfBible as BibleBook[],
  nvi: nviBible as BibleBook[],
};

const VERSIONS: { key: BibleVersionKey; label: string; name: string }[] = [
  { key: 'aa', label: 'AA', name: 'Almeida Atualizada' },
  { key: 'acf', label: 'ACF', name: 'Almeida Corrigida Fiel' },
  { key: 'nvi', label: 'NVI', name: 'Nova Versão Internacional' },
];

const OLD_TESTAMENT_BOOKS = 39;

const TESTAMENTS: { key: TestamentKey; label: string; range: string }[] = [
  { key: 'old', label: 'Antigo Testamento', range: 'Gênesis a Malaquias' },
  { key: 'new', label: 'Novo Testamento', range: 'Mateus a Apocalipse' },
];

const STEPS: { key: Step; label: string }[] = [
  { key: 'testament', label: 'Testamento' },
  { key: 'book', label: 'Livro' },
  { key: 'chapter', label: 'Capítulo' },
  { key: 'reader', label: 'Leitura' },
];

const MAX_SEARCH_RESULTS = 60;

const testamentOfBook = (bookIndex: number): TestamentKey =>
  bookIndex < OLD_TESTAMENT_BOOKS ? 'old' : 'new';

const formatVerseRanges = (verseIndexes: number[]) => {
  const sorted = [...verseIndexes].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    const isRangeEnd = i === sorted.length - 1 || sorted[i + 1] !== sorted[i] + 1;
    if (isRangeEnd) {
      ranges.push(sorted[start] === sorted[i] ? `${sorted[i] + 1}` : `${sorted[start] + 1}-${sorted[i] + 1}`);
      start = i + 1;
    }
  }

  return ranges.join(', ');
};

const previousStep = (step: Step): Step => {
  if (step === 'reader') return 'chapter';
  if (step === 'chapter') return 'book';
  return 'testament';
};

export default function BibleScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string }>();
  const index = BIBLE_BOOKS.findIndex((book) => book.id === params.book);
  const chapter = Number(params.chapter);
  const valid = index >= 0 && Number.isInteger(chapter) && chapter >= 1 && chapter <= BIBLE_BOOKS[index].chapters;
  return <BibleReader key={valid ? `${index}:${chapter}` : 'browse'} initialBook={valid ? index : undefined} initialChapter={valid ? chapter - 1 : undefined} />;
}

function BibleReader({ initialBook, initialChapter }: { initialBook?: number; initialChapter?: number }) {
  const theme = useTheme();
  const { progress, ready: progressReady } = useReadingProgress();
  const styles = useMemo(() => buildStyles(theme), [theme]);
  const scrollRef = useRef<ScrollView>(null);

  const [version, setVersion] = useState<BibleVersionKey>('aa');
  const [step, setStep] = useState<Step>(initialBook === undefined ? 'testament' : 'reader');
  const [testament, setTestament] = useState<TestamentKey>(testamentOfBook(initialBook ?? 0));
  const [bookIndex, setBookIndex] = useState(initialBook ?? 0);
  const [chapterIndex, setChapterIndex] = useState(initialChapter ?? 0);
  const [query, setQuery] = useState('');
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);

  const bible = BIBLE_DATA[version];
  // Versículo tema da temporada na versão escolhida: 2 Coríntios 8:11 nos 69 anos,
  // João 3:16 no Natal e 1 Coríntios 15:58 no Ano Novo (constants/seasons.ts). Fora das temporadas, nada.
  const season = getSeason();
  const seasonVerse =
    season === 'aniversario' ? THEME_VERSE : season === 'natal' ? NATAL_VERSE : season === 'anonovo' ? ANO_NOVO_VERSE : null;
  const themeVerse = useMemo(() => {
    if (!seasonVerse) return null;
    const book = bible.find((item) => item.abbrev === seasonVerse.bookAbbrev);
    return book?.chapters[seasonVerse.chapterIndex]?.[seasonVerse.verseIndex] ?? null;
  }, [bible, seasonVerse]);
  const selectedBook = bible[bookIndex];
  const selectedChapter = selectedBook.chapters[chapterIndex] ?? [];
  const stepIndex = STEPS.findIndex((item) => item.key === step);
  const testamentLabel = TESTAMENTS.find((item) => item.key === testament)?.label ?? '';

  const testamentBooks = useMemo(() => {
    const start = testament === 'old' ? 0 : OLD_TESTAMENT_BOOKS;
    const end = testament === 'old' ? OLD_TESTAMENT_BOOKS : bible.length;
    return bible.slice(start, end).map((book, offset) => ({ book, index: start + offset }));
  }, [bible, testament]);

  const searchResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery.length < 3) return [];

    const results: SearchResult[] = [];
    for (let b = 0; b < bible.length; b += 1) {
      const book = bible[b];
      for (let c = 0; c < book.chapters.length; c += 1) {
        const chapter = book.chapters[c];
        for (let v = 0; v < chapter.length; v += 1) {
          const verse = chapter[v];
          if (verse.toLowerCase().includes(normalizedQuery)) {
            results.push({ bookIndex: b, chapterIndex: c, verseIndex: v, text: verse });
            if (results.length >= MAX_SEARCH_RESULTS) return results;
          }
        }
      }
    }
    return results;
  }, [bible, query]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [step, bookIndex, chapterIndex]);

  // Registered only after the first step so it runs before the tabs layout handler,
  // which sends the user back home.
  useEffect(() => {
    if (step === 'testament') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(previousStep);
      return true;
    });

    return () => subscription.remove();
  }, [step]);

  const chooseVersion = (next: BibleVersionKey) => {
    setVersion(next);
    if (chapterIndex >= BIBLE_DATA[next][bookIndex].chapters.length) setChapterIndex(0);
    setSelectedVerses([]);
  };

  const chooseTestament = (next: TestamentKey) => {
    setTestament(next);
    setStep('book');
  };

  const chooseBook = (nextBookIndex: number) => {
    setBookIndex(nextBookIndex);
    setChapterIndex(0);
    setSelectedVerses([]);
    setStep('chapter');
  };

  const chooseChapter = (nextChapterIndex: number) => {
    setChapterIndex(nextChapterIndex);
    setSelectedVerses([]);
    setStep('reader');
  };

  const goToResult = (result: SearchResult) => {
    setTestament(testamentOfBook(result.bookIndex));
    setBookIndex(result.bookIndex);
    setChapterIndex(result.chapterIndex);
    setSelectedVerses([result.verseIndex]);
    setStep('reader');
  };

  const hasPreviousChapter = bookIndex > 0 || chapterIndex > 0;
  const hasNextChapter =
    bookIndex < bible.length - 1 || chapterIndex < selectedBook.chapters.length - 1;

  const moveChapter = (delta: 1 | -1) => {
    let nextBook = bookIndex;
    let nextChapter = chapterIndex + delta;

    if (nextChapter < 0) {
      nextBook -= 1;
      if (nextBook < 0) return;
      nextChapter = bible[nextBook].chapters.length - 1;
    } else if (nextChapter >= selectedBook.chapters.length) {
      nextBook += 1;
      if (nextBook >= bible.length) return;
      nextChapter = 0;
    }

    setTestament(testamentOfBook(nextBook));
    setBookIndex(nextBook);
    setChapterIndex(nextChapter);
    setSelectedVerses([]);
  };

  const toggleVerse = (verseIndex: number) => {
    setSelectedVerses((current) =>
      current.includes(verseIndex)
        ? current.filter((item) => item !== verseIndex)
        : [...current, verseIndex],
    );
  };

  const shareSelectedVerses = async () => {
    const sorted = [...selectedVerses].sort((a, b) => a - b);
    const message = `${selectedBook.name} ${chapterIndex + 1}:${formatVerseRanges(sorted)}\n\n${sorted
      .map((index) => `${index + 1}. ${selectedChapter[index]}`)
      .join('\n')}\n\n${SHARE_FOOTER}`;

    await Share.share({ message });
  };

  const chapterNav = (withShare: boolean) => (
    <View style={styles.readerActions}>
      <Pressable
        disabled={!hasPreviousChapter}
        style={[styles.secondaryButton, !hasPreviousChapter && styles.buttonDisabled]}
        onPress={() => moveChapter(-1)}>
        <Text style={styles.secondaryButtonText}>‹ Anterior</Text>
      </Pressable>
      {withShare && selectedVerses.length > 0 && (
        <Pressable style={styles.secondaryButton} onPress={shareSelectedVerses}>
          <Text style={styles.secondaryButtonText}>
            Compartilhar ({selectedVerses.length})
          </Text>
        </Pressable>
      )}
      <Pressable
        disabled={!hasNextChapter}
        style={[styles.secondaryButton, !hasNextChapter && styles.buttonDisabled]}
        onPress={() => moveChapter(1)}>
        <Text style={styles.secondaryButtonText}>Próximo ›</Text>
      </Pressable>
    </View>
  );

  const title =
    step === 'testament'
      ? 'Bíblia SIBB'
      : step === 'book'
        ? testamentLabel
        : step === 'chapter'
          ? selectedBook.name
          : `${selectedBook.name} ${chapterIndex + 1}`;

  const subtitle =
    step === 'testament'
      ? 'Escolha o testamento para começar a leitura.'
      : step === 'book'
        ? 'Escolha um livro.'
        : step === 'chapter'
          ? 'Escolha um capítulo.'
          : `${testamentLabel} · ${VERSIONS.find((item) => item.key === version)?.name}`;

  const versionSelector = (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>Versão</Text>
      <View style={styles.segmented}>
        {VERSIONS.map((item) => (
          <Pressable
            key={item.key}
            style={[styles.segmentButton, version === item.key && styles.segmentButtonActive]}
            onPress={() => chooseVersion(item.key)}>
            <Text style={[styles.segmentText, version === item.key && styles.segmentTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.helperText}>{VERSIONS.find((item) => item.key === version)?.name}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.textControls}><TextSizeControls /></View>
      <ScrollView
        ref={scrollRef}
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.stepper}>
          {STEPS.map((item, index) => {
            const isCurrent = index === stepIndex;
            const isDone = index < stepIndex;

            return (
              <Pressable
                key={item.key}
                disabled={!isDone}
                style={[
                  styles.stepChip,
                  isCurrent && styles.stepChipCurrent,
                  isDone && styles.stepChipDone,
                ]}
                onPress={() => setStep(item.key)}>
                <Text
                  style={[
                    styles.stepNumber,
                    (isCurrent || isDone) && styles.stepTextHighlight,
                  ]}>
                  {index + 1}
                </Text>
                <Text
                  style={[
                    styles.stepLabel,
                    isCurrent && styles.stepLabelCurrent,
                    isDone && styles.stepLabelDone,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.header}>
          {step !== 'testament' && (
            <Pressable style={styles.backButton} onPress={() => setStep(previousStep)}>
              <Text style={styles.backButtonText}>‹ Voltar</Text>
            </Pressable>
          )}
          <Text style={styles.kicker}>Etapa {stepIndex + 1} de {STEPS.length}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {step === 'testament' && (
          <>
            <View style={styles.searchBox}>
              <Text style={styles.sectionLabel}>Buscar</Text>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Digite ao menos 3 letras"
                placeholderTextColor={theme.textSecondary}
                style={styles.input}
                returnKeyType="search"
              />
            </View>

            {query.trim().length >= 3 && (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => `${item.bookIndex}-${item.chapterIndex}-${item.verseIndex}`}
                scrollEnabled={false}
                ListHeaderComponent={
                  <Text style={styles.resultSummary}>
                    {searchResults.length} resultado{searchResults.length === 1 ? '' : 's'}
                    {searchResults.length >= MAX_SEARCH_RESULTS ? ' encontrados, mostrando os primeiros' : ''}
                  </Text>
                }
                ListEmptyComponent={<Text style={styles.emptyText}>Nenhum versículo encontrado.</Text>}
                renderItem={({ item }) => (
                  <Pressable style={styles.searchResult} onPress={() => goToResult(item)}>
                    <Text style={styles.searchRef}>
                      {bible[item.bookIndex].name} {item.chapterIndex + 1}:{item.verseIndex + 1}
                    </Text>
                    <Text numberOfLines={3} style={styles.searchText}>
                      {item.text}
                    </Text>
                  </Pressable>
                )}
              />
            )}

            <Anniversary69Banner />
            <ChristmasBanner />
            <NewYearBanner />

            {versionSelector}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Testamento</Text>
              {TESTAMENTS.map((item) => (
                <Pressable
                  key={item.key}
                  style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
                  onPress={() => chooseTestament(item.key)}>
                  <View style={styles.optionTextWrap}>
                    <Text style={styles.optionTitle}>{item.label}</Text>
                    <Text style={styles.optionSubtitle}>
                      {item.range} · {item.key === 'old' ? OLD_TESTAMENT_BOOKS : bible.length - OLD_TESTAMENT_BOOKS} livros
                    </Text>
                  </View>
                  <Text style={styles.optionArrow}>›</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {step === 'book' && <Anniversary69Banner />}
        {step === 'book' && <ChristmasBanner />}
        {step === 'book' && <NewYearBanner />}

        {step === 'book' && (
          <View style={styles.bookGrid}>
            {testamentBooks.map(({ book, index }) => (
              <Pressable
                key={book.abbrev}
                style={({ pressed }) => [
                  styles.bookButton,
                  bookIndex === index && styles.bookButtonActive,
                  pressed && styles.optionCardPressed,
                ]}
                onPress={() => chooseBook(index)}>
                <Text style={[styles.bookText, bookIndex === index && styles.bookTextActive]}>
                  {book.name}
                </Text>
                <Text style={[styles.bookMeta, bookIndex === index && styles.bookTextActive]}>
                  {book.chapters.length} {book.chapters.length === 1 ? 'capítulo' : 'capítulos'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {step === 'chapter' && (
          <View style={styles.chapterGrid}>
            {selectedBook.chapters.map((_, index) => (
              <Pressable
                key={`${selectedBook.abbrev}-${index}`}
                style={({ pressed }) => [
                  styles.chapterButton,
                  chapterIndex === index && styles.chapterButtonActive,
                  pressed && styles.optionCardPressed,
                ]}
                onPress={() => chooseChapter(index)}>
                <Text style={[styles.chapterText, chapterIndex === index && styles.chapterTextActive]}>
                  {index + 1}{progressReady && progress[chapterKey(BIBLE_BOOKS[bookIndex].id, index + 1)] ? ' ✓' : ''}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {step === 'reader' && (
          <>
            {themeVerse && seasonVerse ? (
              <ThemeVerseCard
                text={themeVerse}
                reference={seasonVerse.ref}
                kicker={season === 'natal' ? 'VERSÍCULO DE NATAL' : season === 'anonovo' ? 'VERSÍCULO DO ANO NOVO' : undefined}
              />
            ) : null}

            {versionSelector}

            {chapterNav(true)}
            <ChapterReadControl bookId={BIBLE_BOOKS[bookIndex].id} chapter={chapterIndex + 1} />

            <View style={styles.reader}>
              {selectedChapter.map((verse, index) => (
                <Pressable
                  key={`${selectedBook.abbrev}-${chapterIndex}-${index}`}
                  style={[
                    styles.verseRow,
                    selectedVerses.includes(index) && styles.verseRowSelected,
                  ]}
                  onPress={() => toggleVerse(index)}>
                  <Text style={styles.verseNumber}>{index + 1}</Text>
                  <Text style={styles.verseText}>{verse}</Text>
                </Pressable>
              ))}
            </View>

            {chapterNav(false)}
            <ChapterReadControl bookId={BIBLE_BOOKS[bookIndex].id} chapter={chapterIndex + 1} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function buildStyles(theme: ThemeColors) {
  const accent = theme.accent;
  const accentLight = theme.accentLight;
  const border = theme.backgroundSelected;

  return StyleSheet.create({
    textControls: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.two,
    },
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.three,
      paddingBottom: BottomTabInset + Spacing.four,
      gap: Spacing.three,
    },
    header: {
      gap: Spacing.one,
      paddingVertical: Spacing.two,
    },
    kicker: {
      color: theme.highlightText,
      fontSize: 12,
      fontFamily: BrandFonts.title,
      letterSpacing: 1.2,
      alignSelf: 'flex-start',
      overflow: 'hidden',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radii.pill,
      backgroundColor: 'rgba(245,184,28,0.16)',
      textTransform: 'uppercase',
    },
    title: {
      color: theme.text,
      fontSize: 34,
      fontFamily: BrandFonts.displayBlack,
      lineHeight: 40,
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: 15,
      lineHeight: 22,
    },
    searchBox: {
      gap: Spacing.two,
    },
    input: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: border,
      borderRadius: Radii.pill,
      paddingHorizontal: Spacing.three,
      color: theme.text,
      backgroundColor: theme.backgroundElement,
      fontSize: 16,
    },
    resultSummary: {
      color: theme.textSecondary,
      fontSize: 13,
      marginBottom: Spacing.two,
      fontWeight: '600',
    },
    searchResult: {
      borderWidth: 1,
      borderColor: border,
      borderRadius: Radii.card,
      padding: Spacing.three,
      marginBottom: Spacing.two,
      backgroundColor: theme.backgroundElement,
      gap: Spacing.one,
    },
    searchRef: {
      color: theme.chapterNumber,
      fontSize: 13,
      fontFamily: BrandFonts.title,
    },
    searchText: {
      color: theme.text,
      fontSize: 14,
      lineHeight: 22,
      fontFamily: BrandFonts.reading,
    },
    emptyText: {
      color: theme.textSecondary,
      paddingVertical: Spacing.three,
    },
    section: {
      gap: Spacing.two,
    },
    sectionLabel: {
      color: theme.textSecondary,
      fontSize: 14,
      fontFamily: BrandFonts.title,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    segmented: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: border,
      borderRadius: Radii.pill,
      overflow: 'hidden',
      backgroundColor: theme.backgroundElement,
    },
    segmentButton: {
      flex: 1,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.two,
    },
    segmentButtonActive: {
      backgroundColor: accent,
      borderRadius: Radii.pill,
    },
    segmentText: {
      color: theme.textSecondary,
      fontFamily: BrandFonts.title,
      fontSize: 13,
    },
    segmentTextActive: {
      color: theme.onAccent,
    },
    helperText: {
      color: theme.textSecondary,
      fontSize: 13,
    },
    bookGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    bookButton: {
      width: '48.5%',
      borderWidth: 1,
      borderColor: border,
      borderRadius: Radii.card,
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      minHeight: 58,
      justifyContent: 'center',
      gap: 2,
      backgroundColor: theme.backgroundElement,
    },
    bookButtonActive: {
      backgroundColor: accent,
      borderColor: accent,
    },
    bookText: {
      color: theme.text,
      fontSize: 15,
      fontFamily: BrandFonts.title,
    },
    bookMeta: {
      color: theme.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    bookTextActive: {
      color: theme.onAccent,
    },
    secondaryButton: {
      flex: 1,
      minWidth: 120,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: accent,
      borderRadius: Radii.pill,
      paddingHorizontal: Spacing.three,
    },
    secondaryButtonText: {
      color: accent,
      fontSize: 13,
      fontFamily: BrandFonts.title,
    },
    chapterGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    chapterButton: {
      minWidth: 56,
      minHeight: 56,
      padding: Spacing.two,
      borderRadius: Radii.chapter,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: border,
      backgroundColor: theme.cell,
    },
    chapterButtonActive: {
      backgroundColor: accent,
      borderColor: accent,
    },
    chapterText: {
      color: theme.text,
      fontSize: 16,
      fontFamily: BrandFonts.title,
    },
    chapterTextActive: {
      color: theme.onAccent,
    },
    stepper: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.one,
    },
    stepChip: {
      flex: 1,
      minWidth: '40%',
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      borderRadius: Radii.chapter,
      borderWidth: 1,
      borderColor: border,
      backgroundColor: theme.backgroundElement,
      paddingHorizontal: 2,
    },
    stepChipCurrent: {
      backgroundColor: accent,
      borderColor: accent,
    },
    stepChipDone: {
      borderColor: accentLight,
    },
    stepNumber: {
      color: theme.textSecondary,
      fontSize: 13,
      lineHeight: 15,
      fontWeight: '900',
    },
    stepTextHighlight: {
      color: accentLight,
    },
    stepLabel: {
      color: theme.textSecondary,
      fontSize: 10,
      fontWeight: '700',
    },
    stepLabelCurrent: {
      color: theme.onAccent,
    },
    stepLabelDone: {
      color: accentLight,
    },
    backButton: {
      alignSelf: 'flex-start',
      minHeight: 36,
      justifyContent: 'center',
      paddingRight: Spacing.three,
    },
    backButtonText: {
      color: accentLight,
      fontSize: 15,
      fontFamily: BrandFonts.title,
    },
    optionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
      minHeight: 84,
      borderWidth: 1,
      borderColor: border,
      borderRadius: Radii.card,
      padding: Spacing.three,
      backgroundColor: theme.backgroundElement,
    },
    optionCardPressed: {
      opacity: 0.78,
    },
    optionTextWrap: {
      flex: 1,
      gap: Spacing.one,
    },
    optionTitle: {
      color: theme.text,
      fontSize: 18,
      lineHeight: 24,
      fontFamily: BrandFonts.title,
    },
    optionSubtitle: {
      color: theme.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
    optionArrow: {
      color: theme.highlightText,
      fontSize: 28,
      lineHeight: 30,
      fontWeight: '300',
    },
    readerActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    buttonDisabled: {
      opacity: 0.4,
    },
    reader: {
      borderTopWidth: 1,
      borderTopColor: border,
      paddingTop: Spacing.three,
      gap: Spacing.two,
    },
    verseRow: {
      flexDirection: 'row',
      gap: Spacing.two,
      borderRadius: Radii.chapter,
      paddingVertical: Spacing.two,
      paddingHorizontal: Spacing.two,
    },
    verseRowSelected: {
      // Destaque de versículo: dourado 25% (guia, seção 2.2).
      backgroundColor: 'rgba(245,184,28,0.25)',
    },
    verseNumber: {
      color: theme.verseNumber,
      fontSize: 12,
      lineHeight: 23,
      fontFamily: BrandFonts.title,
      minWidth: 22,
      textAlign: 'right',
    },
    verseText: {
      flex: 1,
      color: theme.text,
      fontSize: 18,
      lineHeight: 30,
      fontFamily: BrandFonts.reading,
    },
  });
}
