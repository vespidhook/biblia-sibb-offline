import { isAnniversaryActive } from '@/constants/anniversary';

// Temas sazonais (abertura, selo, faixa e versículo tema). Fica permanente, todo ano:
//   Natal:    15/12 a 25/12
//   Ano Novo: 26/12 a 10/01
// Para o próximo ano, atualize só os dados em NATAL e ANO_NOVO abaixo.
export const NATAL = {
  culto: new Date(2026, 11, 24, 19, 30), // data e hora do Culto de Natal (horário local)
  cultoTexto: 'Culto de Natal: quinta, 24/12, às 19h30',
} as const;

// Versículo tema do Natal: João 3:16 (texto vem da versão que a pessoa lê).
export const NATAL_VERSE = { bookAbbrev: 'jo', chapterIndex: 2, verseIndex: 15, ref: 'João 3:16' } as const;

export const ANO_NOVO = {
  tema: 'O ano da continuidade', // tema do ano (enviado pelo pastor)
  vigiliaFim: new Date(2027, 0, 1, 0, 0),
  vigiliaTexto: 'Mini Vigília: 31/12, das 21h à 0h',
} as const;

// Versículo do Ano Novo: 1 Coríntios 15:58 (texto vem da versão que a pessoa lê).
export const ANO_NOVO_VERSE = { bookAbbrev: '1co', chapterIndex: 14, verseIndex: 57, ref: '1 Coríntios 15:58' } as const;

export type Season = 'aniversario' | 'natal' | 'anonovo' | null;

export function isChristmasSeason(now = new Date()) {
  return now.getMonth() === 11 && now.getDate() >= 15 && now.getDate() <= 25;
}

export function isNewYearSeason(now = new Date()) {
  const m = now.getMonth();
  const d = now.getDate();
  return (m === 11 && d >= 26) || (m === 0 && d <= 10);
}

// Ano que está chegando (em dezembro) ou que acabou de chegar (em janeiro).
export function newYearNumber(now = new Date()) {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function newYearMidnight(now = new Date()) {
  return new Date(newYearNumber(now), 0, 1, 0, 0, 0);
}

// Até 3h depois do início do culto a faixa convida; depois deseja Feliz Natal.
export function isChristmasServiceAhead(now = new Date()) {
  return now.getTime() <= NATAL.culto.getTime() + 3 * 60 * 60 * 1000;
}

export function getSeason(now = new Date()): Season {
  if (isAnniversaryActive(now)) return 'aniversario';
  if (isChristmasSeason(now)) return 'natal';
  if (isNewYearSeason(now)) return 'anonovo';
  return null;
}
