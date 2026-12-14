import { AGES, AGE_LABEL, type Product } from '../data/products';
import type { CalcResult } from './calc';

const VERDICT_LABEL = { ok: '정상', loss: '역마진', unknown: '판정 불가' } as const;

const escape = (v: unknown): string => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** 옵션당 한 줄짜리 CSV. 엑셀에서 한글이 깨지지 않도록 BOM 을 붙인다. */
export function toCsv(product: Product, result: CalcResult, feePct: number): string {
  const ages = result.hasChild ? AGES : (['adult'] as const);
  const header = [
    '상품ID',
    '상품명',
    '옵션ID',
    '옵션명',
    '판매상태',
    '대표',
    '대표 판매가',
    '수수료율(%)',
    ...ages.flatMap((a) => {
      const l = AGE_LABEL[a];
      return [
        `${l} 원가`,
        `${l} 판매가`,
        `${l} 원래 판매가`,
        `${l} 수수료`,
        `${l} 마진`,
        `${l} 마진율(%)`,
        `${l} 판정`,
        `${l} 옵션가`,
      ];
    }),
  ];

  const repLabel = result.rep ? `${AGE_LABEL[result.rep.age]}` : '';
  const lines = result.rows.map((row) => [
    product.id,
    product.name,
    row.option.id,
    row.option.name,
    row.option.active ? '판매중' : '판매중지',
    row.isRep ? `대표(${repLabel})` : '',
    result.repPrice,
    feePct,
    ...ages.flatMap((a) => {
      const c = row.cells[a];
      return [
        c.cost,
        c.sale,
        c.originalSale === undefined ? '' : c.originalSale,
        c.fee,
        c.margin,
        c.marginPct,
        VERDICT_LABEL[c.verdict],
        c.optionPrice,
      ];
    }),
  ]);

  return '﻿' + [header, ...lines].map((r) => r.map(escape).join(',')).join('\r\n');
}

export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
