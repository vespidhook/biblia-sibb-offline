import { isAnniversaryActive } from '@/constants/anniversary';

// Temas sazonais (abertura, selo, faixa e versículo tema). Fica permanente:
// todo ano o tema de Natal entra sozinho em 15/12 e sai em 06/01.
// Para o próximo Natal, atualize só os dados do culto em NATAL abaixo.
export const NATAL = {
  culto: new Date(2026, 11, 24, 19, 30), // data e hora do Culto de Natal (horário local)
  cultoTexto: 'Culto de Natal: quinta, 24/12, às 19h30',
} as const;

// Versículo tema do Natal: João 3:16 (texto vem da versão que a pessoa lê).
export const NATAL_VERSE = { bookAbbrev: 'jo', chapterIndex: 2, verseIndex: 15, ref: 'João 3:16' } as const;

export type Season = 'aniversario' | 'natal' | null;

export function isChristmasSeason(now = new Date()) {
  const m = now.getMonth();
  const d = now.getDate();
  return (m === 11 && d >= 15) || (m === 0 && d <= 6);
}

// Até 3h depois do início do culto a faixa convida; depois deseja Feliz Natal.
export function isChristmasServiceAhead(now = new Date()) {
  return now.getTime() <= NATAL.culto.getTime() + 3 * 60 * 60 * 1000;
}

export function getSeason(now = new Date()): Season {
  if (isAnniversaryActive(now)) return 'aniversario';
  if (isChristmasSeason(now)) return 'natal';
  return null;
}
