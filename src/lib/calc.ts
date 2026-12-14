/**
 * 옵션가·마진 계산. 화면과 분리된 순수 함수만 둔다.
 *
 * 배경: 오픈마켓 상품은 판매가가 하나뿐이고, 나머지 옵션은 그 판매가에서의
 * '추가금(옵션가)'으로 등록한다. 운영자는 옵션마다 (옵션 판매가 − 대표 판매가)를
 * 손으로 계산하고, 수수료를 떼고도 남는지(역마진 여부)는 따로 확인해야 했다.
 *
 * 원칙
 * - 금액은 모두 정수(원)로 계산한다. 퍼센트는 0.01% 단위 정수로 바꿔 부동소수 오차를 없앤다.
 * - 수수료는 올림, 그래서 마진이 실제보다 좋아 보이지 않는다.
 * - 값이 없거나 모호하면 그럴듯한 숫자 대신 null(빈칸)을 돌려준다. 0원과 '없음'은 다르다.
 */
import { AGES, type Age, type Product, type ProductOption } from '../data/products';

export type Verdict = 'ok' | 'loss' | 'unknown';

export interface RepKey {
  optionId: string;
  age: Age;
}

/** 직접 고친 판매가. 키는 `${optionId}:${age}`, null 은 '가격 없음'으로 고친 것. */
export type SaleOverrides = Record<string, number | null>;

export const overrideKey = (optionId: string, age: Age) => `${optionId}:${age}`;

export interface MarginInfo {
  fee: number | null;
  margin: number | null;
  /** 판매가 대비 마진율(%) */
  marginPct: number | null;
  verdict: Verdict;
}

export interface Cell extends MarginInfo {
  sale: number | null;
  /** 판매가를 고쳤을 때 원래 값 (고치지 않았으면 undefined) */
  originalSale?: number | null;
  cost: number | null;
  /** 대표 판매가 대비 추가금. 판매가가 없으면 null */
  optionPrice: number | null;
}

export interface Row {
  option: ProductOption;
  cells: Record<Age, Cell>;
  isRep: boolean;
  /** 대표와 같은 연령 칸의 옵션가가 음수인지 */
  isNegative: boolean;
}

export interface Summary {
  loss: Record<Age, number>;
  negative: number;
  noCost: number;
  inactive: number;
}

export interface CalcResult {
  rows: Row[];
  rep: RepKey | null;
  repPrice: number | null;
  /** 대표를 자동으로 고른 경우 */
  repAuto: boolean;
  /** 사용자가 고른 대표에 가격이 없어 자동 대표로 되돌린 경우 */
  repFellBack: boolean;
  hasChild: boolean;
  summary: Summary;
}

// ── 숫자 도우미 ─────────────────────────────────────────────────────────────

/** 퍼센트를 0.01% 단위 정수로. 5.5% → 550 */
export const toBasisPoints = (pct: number): number => Math.round(pct * 100);

/** 정수 나눗셈 올림 (양수 분모 전제) */
const ceilDiv = (a: number, b: number): number => Math.floor((a + b - 1) / b);

/** 0.5 는 0 에서 먼 쪽으로 반올림 (ROUND_HALF_UP) */
export const roundHalfUp = (value: number, places: number): number => {
  const f = 10 ** places;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.floor(Math.abs(value) * f + 0.5 + 1e-9)) / f;
};

const isPrice = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0;

// ── 마진 ───────────────────────────────────────────────────────────────────

/**
 * 이 판매가로 팔았을 때 수수료·마진.
 * 수수료 = ceil(판매가 × 수수료%), 마진 = 판매가 − 수수료 − 원가. 마진 0 은 손해가 아니다.
 */
export function marginOf(
  sale: number | null,
  cost: number | null,
  feePct: number,
  pctPlaces = 1,
): MarginInfo {
  if (!(feePct >= 0)) throw new RangeError(`feePct must be >= 0: ${feePct}`);
  if (!isPrice(sale)) return { fee: null, margin: null, marginPct: null, verdict: 'unknown' };

  const fee = ceilDiv(sale * toBasisPoints(feePct), 10000);
  if (!isPrice(cost)) return { fee, margin: null, marginPct: null, verdict: 'unknown' };

  const margin = sale - fee - cost;
  return {
    fee,
    margin,
    marginPct: roundHalfUp((margin / sale) * 100, pctPlaces),
    verdict: margin >= 0 ? 'ok' : 'loss',
  };
}

/**
 * 목표 마진율을 맞추는 판매가 = ceil(원가 / (1 − 수수료% − 목표마진%)).
 * marginOf 의 역산이다. 원가가 없거나 수수료 + 목표가 100% 이상이면 맞출 수 없으므로 null.
 * 예) 원가 85,000 / 수수료 10% / 목표 3% → 85,000 / 0.87 = 97,701.1 → 97,702
 */
export function targetSale(cost: number | null, feePct: number, targetPct: number): number | null {
  if (!isPrice(cost)) return null;
  const denom = 10000 - toBasisPoints(feePct) - toBasisPoints(targetPct);
  if (denom <= 0) return null;
  return ceilDiv(cost * 10000, denom);
}

// ── 대표 선정 ──────────────────────────────────────────────────────────────

const effectiveSale = (option: ProductOption, age: Age, overrides?: SaleOverrides) => {
  const key = overrideKey(option.id, age);
  const v = overrides && key in overrides ? overrides[key] : option.sale[age];
  return isPrice(v) ? v : null;
};

const sortOptions = (options: ProductOption[]) =>
  [...options].sort((a, b) => a.sortNo - b.sortNo || a.id.localeCompare(b.id));

/**
 * 자동 대표 = 판매 중인 옵션 × 성인/아동 중 판매가가 가장 낮은 칸.
 * 아동가를 대표 판매가로 잡는 상품이 있어 연령을 가리지 않는다.
 * 동률이면 정렬순서 → 성인 먼저.
 */
export function pickRepresentative(
  options: ProductOption[],
  overrides?: SaleOverrides,
): RepKey | null {
  let best: { price: number; key: RepKey } | null = null;
  for (const option of sortOptions(options)) {
    if (!option.active) continue;
    for (const age of AGES) {
      const price = effectiveSale(option, age, overrides);
      if (price === null) continue;
      if (!best || price < best.price) best = { price, key: { optionId: option.id, age } };
    }
  }
  return best?.key ?? null;
}

// ── 전체 계산 ──────────────────────────────────────────────────────────────

export interface CalcInput {
  feePct: number;
  /** 사용자가 고른 대표. null/undefined 면 자동 */
  rep?: RepKey | null;
  overrides?: SaleOverrides;
}

export function calculate(product: Product, input: CalcInput): CalcResult {
  const { feePct, overrides } = input;
  const options = sortOptions(product.options);

  // 1) 대표 확정: 고른 칸에 가격이 없으면 자동 대표로 되돌린다 (전 행이 빈칸이 되지 않게)
  let rep: RepKey | null = null;
  let repAuto = true;
  let repFellBack = false;
  if (input.rep) {
    const chosen = options.find((o) => o.id === input.rep!.optionId);
    if (chosen && effectiveSale(chosen, input.rep.age, overrides) !== null) {
      rep = input.rep;
      repAuto = false;
    } else {
      repFellBack = true;
    }
  }
  if (!rep) rep = pickRepresentative(options, overrides);

  const repOption = rep ? options.find((o) => o.id === rep!.optionId) : undefined;
  const repPrice = rep && repOption ? effectiveSale(repOption, rep.age, overrides) : null;

  // 2) 행 계산: 성인·아동 모두 같은 대표 판매가에서 뺀다 (상품 판매가는 하나뿐이므로)
  const summary: Summary = { loss: { adult: 0, child: 0 }, negative: 0, noCost: 0, inactive: 0 };
  const rows: Row[] = options.map((option) => {
    const cells = {} as Record<Age, Cell>;
    for (const age of AGES) {
      const key = overrideKey(option.id, age);
      const edited = overrides !== undefined && key in overrides;
      const sale = effectiveSale(option, age, overrides);
      const cost = isPrice(option.cost[age]) ? option.cost[age] : null;
      const m = marginOf(sale, cost, feePct);
      cells[age] = {
        sale,
        cost,
        ...m,
        optionPrice: sale !== null && repPrice !== null ? sale - repPrice : null,
        ...(edited ? { originalSale: isPrice(option.sale[age]) ? option.sale[age] : null } : {}),
      };
      if (m.verdict === 'loss') summary.loss[age] += 1;
      if (sale !== null && cost === null) summary.noCost += 1;
    }

    // 음수 경고는 대표와 같은 연령 칸에만 건다. 성인 대표일 때 아동 옵션가가 음수인 건
    // 아동이 싸서 생기는 정상값이다.
    const sameAge = rep ? cells[rep.age].optionPrice : null;
    const isNegative = sameAge !== null && sameAge < 0;
    if (isNegative) summary.negative += 1;
    if (!option.active) summary.inactive += 1;

    return {
      option,
      cells,
      isRep: rep !== null && option.id === rep.optionId,
      isNegative,
    };
  });

  const hasChild = rows.some((r) => r.cells.child.sale !== null || r.option.sale.child !== null);

  return { rows, rep, repPrice, repAuto, repFellBack, hasChild, summary };
}

/** 대표로 고를 수 있는 칸 목록 (판매가가 있는 옵션 × 연령) */
export function repCandidates(product: Product, overrides?: SaleOverrides) {
  return sortOptions(product.options).flatMap((option) =>
    AGES.flatMap((age) => {
      const price = effectiveSale(option, age, overrides);
      return price === null ? [] : [{ key: { optionId: option.id, age }, option, price }];
    }),
  );
}
