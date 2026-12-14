import { describe, expect, it } from 'vitest';
import { PRODUCTS, type Product, type ProductOption } from '../data/products';
import {
  calculate,
  marginOf,
  overrideKey,
  pickRepresentative,
  repCandidates,
  roundHalfUp,
  targetSale,
} from './calc';

const opt = (id: string, sortNo: number, sale: [number | null, number | null], cost: [number | null, number | null] = [null, null], active = true): ProductOption => ({
  id,
  name: id,
  active,
  sortNo,
  sale: { adult: sale[0], child: sale[1] },
  cost: { adult: cost[0], child: cost[1] },
});

const product = (options: ProductOption[]): Product => ({
  id: 'T',
  name: 'test',
  category: '투어',
  scenario: '',
  options,
});

describe('marginOf', () => {
  it('수수료는 올림하고 마진·마진율을 계산한다', () => {
    // 10,001 × 5% = 500.05 → 501
    expect(marginOf(10001, 9000, 5)).toEqual({ fee: 501, margin: 500, marginPct: 5.0, verdict: 'ok' });
  });

  it('소수 수수료율도 부동소수 오차 없이 계산한다', () => {
    // 12,345 × 5.55% = 685.1475 → 686
    expect(marginOf(12345, null, 5.55).fee).toBe(686);
    // 10,000 × 0.1% = 10 정확히 (0.1 의 부동소수 오차로 11 이 되면 안 된다)
    expect(marginOf(10000, null, 0.1).fee).toBe(10);
  });

  it('마진 0 은 손해가 아니다', () => {
    expect(marginOf(10000, 9500, 5)).toMatchObject({ margin: 0, verdict: 'ok' });
  });

  it('수수료를 떼고 원가보다 적으면 역마진', () => {
    expect(marginOf(49000, 47800, 5)).toMatchObject({ fee: 2450, margin: -1250, verdict: 'loss' });
  });

  it('판매가가 없으면 전부 빈칸, 원가가 없으면 수수료만', () => {
    expect(marginOf(null, 1000, 5)).toEqual({ fee: null, margin: null, marginPct: null, verdict: 'unknown' });
    expect(marginOf(10000, null, 5)).toEqual({ fee: 500, margin: null, marginPct: null, verdict: 'unknown' });
  });

  it('음수 수수료율은 거부한다', () => {
    expect(() => marginOf(1000, 500, -1)).toThrow();
  });
});

describe('roundHalfUp', () => {
  it('0.5 는 0 에서 먼 쪽으로', () => {
    expect(roundHalfUp(2.45, 1)).toBe(2.5);
    expect(roundHalfUp(-2.45, 1)).toBe(-2.5);
    expect(roundHalfUp(1.005, 2)).toBe(1.01);
  });
});

describe('targetSale', () => {
  it('목표 마진율을 맞추는 판매가를 올림으로 역산한다', () => {
    expect(targetSale(85000, 10, 3)).toBe(97702);
  });

  it('역산한 판매가는 실제로 목표 마진율 이상을 낸다', () => {
    for (const cost of [9900, 26500, 85000, 448000]) {
      const sale = targetSale(cost, 5.5, 3.25)!;
      const m = marginOf(sale, cost, 5.5, 2);
      expect(m.margin! / sale).toBeGreaterThanOrEqual(0.0325 - 1e-4);
    }
  });

  it('원가가 없거나 수수료+목표가 100% 이상이면 null', () => {
    expect(targetSale(null, 5, 3)).toBeNull();
    expect(targetSale(10000, 60, 40)).toBeNull();
    expect(targetSale(10000, 70, 40)).toBeNull();
  });
});

describe('pickRepresentative', () => {
  it('성인·아동을 통틀어 가장 싼 칸을 고른다', () => {
    const p = [opt('a', 1, [69000, 39000]), opt('b', 2, [89000, 52000])];
    expect(pickRepresentative(p)).toEqual({ optionId: 'a', age: 'child' });
  });

  it('동률이면 정렬순서, 그다음 성인 먼저', () => {
    expect(pickRepresentative([opt('b', 2, [10000, null]), opt('a', 1, [12000, 10000])])).toEqual({ optionId: 'a', age: 'child' });
    expect(pickRepresentative([opt('a', 1, [10000, 10000])])).toEqual({ optionId: 'a', age: 'adult' });
  });

  it('판매 중지된 옵션은 자동 대표에서 뺀다', () => {
    const p = [opt('off', 1, [1000, null], [null, null], false), opt('on', 2, [5000, null])];
    expect(pickRepresentative(p)).toEqual({ optionId: 'on', age: 'adult' });
  });

  it('가격이 하나도 없으면 null', () => {
    expect(pickRepresentative([opt('a', 1, [null, null])])).toBeNull();
  });
});

describe('calculate', () => {
  const water = PRODUCTS.find((p) => p.id === 'D-2001')!;

  it('성인·아동 모두 같은 대표 판매가에서 뺀다', () => {
    const r = calculate(water, { feePct: 5, rep: { optionId: 'D-2001-01', age: 'adult' } });
    expect(r.repPrice).toBe(45000);
    const afternoon = r.rows.find((x) => x.option.id === 'D-2001-02')!;
    expect(afternoon.cells.adult.optionPrice).toBe(-10000);
    expect(afternoon.cells.child.optionPrice).toBe(28000 - 45000);
  });

  it('음수 경고는 대표와 같은 연령 칸만 센다', () => {
    const r = calculate(water, { feePct: 5, rep: { optionId: 'D-2001-01', age: 'adult' } });
    // 성인 오후권 1건만 음수. 아동 칸들이 음수인 건 정상값이라 세지 않는다
    expect(r.summary.negative).toBe(1);
    expect(r.rows.filter((x) => x.isNegative).map((x) => x.option.id)).toEqual(['D-2001-02']);
  });

  it('대표를 고르지 않으면 가장 싼 칸이 자동 대표가 된다', () => {
    const r = calculate(water, { feePct: 5 });
    expect(r.repAuto).toBe(true);
    expect(r.rep).toEqual({ optionId: 'D-2001-02', age: 'child' });
    expect(r.summary.negative).toBe(0);
  });

  it('가격 없는 칸을 대표로 고르면 자동 대표로 되돌리고 알린다', () => {
    const p = product([opt('a', 1, [10000, null]), opt('b', 2, [20000, 15000])]);
    const r = calculate(p, { feePct: 5, rep: { optionId: 'a', age: 'child' } });
    expect(r.repFellBack).toBe(true);
    expect(r.repAuto).toBe(true);
    expect(r.rep).toEqual({ optionId: 'a', age: 'adult' });
  });

  it('판매가가 없는 칸의 옵션가는 0 이 아니라 null', () => {
    const p = product([opt('a', 1, [10000, null]), opt('b', 2, [20000, null])]);
    const r = calculate(p, { feePct: 5 });
    expect(r.rows[1]!.cells.adult.optionPrice).toBe(10000);
    expect(r.rows[1]!.cells.child.optionPrice).toBeNull();
    expect(r.hasChild).toBe(false);
  });

  it('원가 미입력과 역마진을 센다', () => {
    const r = calculate(water, { feePct: 5 });
    expect(r.summary.noCost).toBe(2); // 선베드 성인·아동
    const lumina = calculate(PRODUCTS[0]!, { feePct: 5 });
    expect(lumina.summary.loss).toEqual({ adult: 1, child: 0 });
    expect(lumina.summary.inactive).toBe(1);
  });

  describe('판매가 직접 수정', () => {
    it('고친 값으로 마진·옵션가가 다시 계산되고 원래 값은 남는다', () => {
      const lumina = PRODUCTS[0]!;
      const key = overrideKey('D-1001-03', 'adult');
      const r = calculate(lumina, { feePct: 5, overrides: { [key]: 52000 } });
      const combo = r.rows.find((x) => x.option.id === 'D-1001-03')!.cells.adult;
      expect(combo.sale).toBe(52000);
      expect(combo.originalSale).toBe(49000);
      expect(combo.verdict).toBe('ok');
      expect(combo.optionPrice).toBe(52000 - r.repPrice!);
      expect(r.summary.loss.adult).toBe(0);
    });

    it('대표 판매가를 고치면 모든 옵션가가 따라 바뀐다', () => {
      const p = product([opt('a', 1, [10000, null]), opt('b', 2, [15000, null])]);
      const r = calculate(p, { feePct: 5, rep: { optionId: 'a', age: 'adult' }, overrides: { 'a:adult': 12000 } });
      expect(r.repPrice).toBe(12000);
      expect(r.rows[1]!.cells.adult.optionPrice).toBe(3000);
    });

    it('대표 칸을 비우면 자동 대표로 되돌린다', () => {
      const p = product([opt('a', 1, [10000, null]), opt('b', 2, [15000, null])]);
      const r = calculate(p, { feePct: 5, rep: { optionId: 'a', age: 'adult' }, overrides: { 'a:adult': null } });
      expect(r.repFellBack).toBe(true);
      expect(r.rep).toEqual({ optionId: 'b', age: 'adult' });
      expect(r.rows[0]!.cells.adult.optionPrice).toBeNull();
    });

    it('고친 값이 더 싸면 자동 대표가 그 칸으로 옮겨 간다', () => {
      const p = product([opt('a', 1, [10000, null]), opt('b', 2, [15000, null])]);
      expect(repCandidates(p, { 'b:adult': 9000 }).find((c) => c.option.id === 'b')!.price).toBe(9000);
      expect(calculate(p, { feePct: 5, overrides: { 'b:adult': 9000 } }).rep).toEqual({ optionId: 'b', age: 'adult' });
    });
  });
});

describe('가상 데이터', () => {
  it('모든 상품에 자동 대표가 있고 ID 가 겹치지 않는다', () => {
    const ids = new Set<string>();
    for (const p of PRODUCTS) {
      expect(pickRepresentative(p.options)).not.toBeNull();
      for (const o of p.options) {
        expect(ids.has(o.id)).toBe(false);
        ids.add(o.id);
      }
    }
  });
});
