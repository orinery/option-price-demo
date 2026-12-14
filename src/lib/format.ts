const won = new Intl.NumberFormat('ko-KR');

/** 12345 → "12,345". null 은 "—" */
export const fmtWon = (v: number | null | undefined): string =>
  v === null || v === undefined ? '—' : won.format(v);

/** 부호까지 붙인 금액. 3000 → "+3,000", -500 → "−500", 0 → "0" */
export const fmtSigned = (v: number | null | undefined): string => {
  if (v === null || v === undefined) return '—';
  if (v === 0) return '0';
  return `${v > 0 ? '+' : '−'}${won.format(Math.abs(v))}`;
};

export const fmtPct = (v: number | null | undefined, places = 1): string =>
  v === null || v === undefined ? '—' : `${v.toFixed(places)}%`;

export type Sign = 'pos' | 'neg' | 'zero' | 'none';

export const signOf = (v: number | null | undefined): Sign =>
  v === null || v === undefined ? 'none' : v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero';
