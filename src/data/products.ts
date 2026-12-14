/**
 * 데모 전용 가상 상품 데이터.
 *
 * 모든 상품명·옵션명·판매가·원가는 지어낸 값이며 실제 상품·업체·계약과 관계없다.
 * 실무 도구에서 자주 부딪히던 상황(역마진, 원가 미입력, 아동가가 더 싼 대표,
 * 비활성 옵션, 아동 요금이 없는 옵션)을 한 번씩 볼 수 있도록 구성했다.
 */

export type Age = 'adult' | 'child';

export const AGES: readonly Age[] = ['adult', 'child'];

export const AGE_LABEL: Record<Age, string> = {
  adult: '성인',
  child: '아동',
};

/** 연령별 금액(원). null 은 '입력 안 됨'이며 0원과 다르다. */
export type AgePrices = Record<Age, number | null>;

export interface ProductOption {
  id: string;
  name: string;
  /** 옵션 아래 작게 붙는 메모 */
  note?: string;
  /** 판매 중지된 옵션은 표에는 보이지만 대표로 자동 선택되지 않는다 */
  active: boolean;
  sortNo: number;
  /** 판매가 */
  sale: AgePrices;
  /** 원가(공급가) */
  cost: AgePrices;
}

export type Category = '투어' | '티켓' | '크루즈' | '다이닝';

export interface Product {
  id: string;
  name: string;
  category: Category;
  /** 상품 선택 목록에 같이 보이는 한 줄 설명 */
  scenario: string;
  options: ProductOption[];
}

export const DEFAULT_FEE_PCT = 5;
export const DEFAULT_TARGET_MARGIN_PCT = 3;

export const PRODUCTS: Product[] = [
  {
    id: 'D-1001',
    name: '루미나 시티 야경 버스 투어',
    category: '투어',
    scenario: '기본 시나리오 · 역마진 옵션 1건, 비활성 옵션 1건',
    options: [
      {
        id: 'D-1001-01',
        name: '19:00 출발 · 2층 오픈탑 버스',
        active: true,
        sortNo: 1,
        sale: { adult: 32000, child: 24000 },
        cost: { adult: 26500, child: 19800 },
      },
      {
        id: 'D-1001-02',
        name: '20:30 출발 · 2층 오픈탑 버스',
        active: true,
        sortNo: 2,
        sale: { adult: 34000, child: 25000 },
        cost: { adult: 27200, child: 20100 },
      },
      {
        id: 'D-1001-03',
        name: '야경 버스 + 스카이 전망대 콤보',
        note: '전망대 입장 포함',
        active: true,
        sortNo: 3,
        sale: { adult: 49000, child: 36000 },
        cost: { adult: 47800, child: 31500 },
      },
      {
        id: 'D-1001-04',
        name: '야경 버스 + 리버 크루즈 콤보',
        active: true,
        sortNo: 4,
        sale: { adult: 58000, child: 43000 },
        cost: { adult: 48900, child: 36200 },
      },
      {
        id: 'D-1001-05',
        name: '프라이빗 밴 (최대 6인)',
        note: '시즌 종료로 판매 중지',
        active: false,
        sortNo: 5,
        sale: { adult: 29000, child: null },
        cost: { adult: 21000, child: null },
      },
    ],
  },
  {
    id: 'D-2001',
    name: '스플래시 아일랜드 워터파크 입장권',
    category: '티켓',
    scenario: '대표를 종일권으로 바꾸면 음수 옵션가 · 원가 미입력',
    options: [
      {
        id: 'D-2001-01',
        name: '종일권',
        active: true,
        sortNo: 1,
        sale: { adult: 45000, child: 36000 },
        cost: { adult: 38000, child: 30200 },
      },
      {
        id: 'D-2001-02',
        name: '오후권 (14시 이후 입장)',
        active: true,
        sortNo: 2,
        sale: { adult: 35000, child: 28000 },
        cost: { adult: 29400, child: 23300 },
      },
      {
        id: 'D-2001-03',
        name: '종일권 + 선베드',
        active: true,
        sortNo: 3,
        sale: { adult: 62000, child: 52000 },
        cost: { adult: null, child: null },
        note: '선베드 원가 확인 중',
      },
      {
        id: 'D-2001-04',
        name: '2일 연속권',
        active: true,
        sortNo: 4,
        sale: { adult: 79000, child: 63000 },
        cost: { adult: 66500, child: 52900 },
      },
    ],
  },
  {
    id: 'D-3001',
    name: '코랄베이 선셋 요트 크루즈',
    category: '크루즈',
    scenario: '아동가가 가장 싼 칸이 대표 · 아동 요금이 없는 옵션',
    options: [
      {
        id: 'D-3001-01',
        name: '선셋 60분 · 쉐어 요트',
        active: true,
        sortNo: 1,
        sale: { adult: 69000, child: 39000 },
        cost: { adult: 55200, child: 30800 },
      },
      {
        id: 'D-3001-02',
        name: '선셋 90분 · 쉐어 요트 + 카나페',
        active: true,
        sortNo: 2,
        sale: { adult: 89000, child: 52000 },
        cost: { adult: 72400, child: 41600 },
      },
      {
        id: 'D-3001-03',
        name: '선셋 90분 · 단독 대관 (최대 8인)',
        note: '1팀 요금 · 아동 구분 없음',
        active: true,
        sortNo: 3,
        sale: { adult: 520000, child: null },
        cost: { adult: 448000, child: null },
      },
    ],
  },
  {
    id: 'D-4001',
    name: '하버뷰 씨푸드 디너 코스',
    category: '다이닝',
    scenario: '성인 요금만 있는 상품 · 수수료를 올리면 역마진 발생',
    options: [
      {
        id: 'D-4001-01',
        name: 'A 코스 · 창가석',
        active: true,
        sortNo: 1,
        sale: { adult: 78000, child: null },
        cost: { adult: 70500, child: null },
      },
      {
        id: 'D-4001-02',
        name: 'B 코스 · 창가석',
        active: true,
        sortNo: 2,
        sale: { adult: 98000, child: null },
        cost: { adult: 86300, child: null },
      },
      {
        id: 'D-4001-03',
        name: '시그니처 코스 · 테라스석',
        active: true,
        sortNo: 3,
        sale: { adult: 135000, child: null },
        cost: { adult: 117600, child: null },
      },
    ],
  },
];
