import { useMemo, useState } from 'react';
import CopyValue from '../components/CopyValue';
import { Field, PercentInput, ProductSelect } from '../components/Field';
import { AGE_LABEL, type Age, type Product } from '../data/products';
import { calculate, overrideKey, repCandidates, type CalcResult, type RepKey, type Row, type SaleOverrides } from '../lib/calc';
import { downloadText, toCsv } from '../lib/csv';
import { fmtPct, fmtSigned, fmtWon } from '../lib/format';

interface Props {
  product: Product;
  onProduct: (p: Product) => void;
  feePct: number;
  onFeePct: (v: number) => void;
}

const AUTO = 'auto';
const repValue = (k: RepKey) => `${k.optionId}|${k.age}`;

export default function OptionPricePage({ product, onProduct, feePct, onFeePct }: Props) {
  const [rep, setRep] = useState<RepKey | null>(null);
  const [overrides, setOverrides] = useState<SaleOverrides>({});
  const [editing, setEditing] = useState(false);

  const result = useMemo(() => calculate(product, { feePct, rep, overrides }), [product, feePct, rep, overrides]);
  const candidates = useMemo(() => repCandidates(product, overrides), [product, overrides]);
  const editCount = Object.keys(overrides).length;

  const changeProduct = (p: Product) => {
    onProduct(p);
    setRep(null);
    setOverrides({});
    setEditing(false);
  };

  const setSale = (optionId: string, age: Age, raw: string, original: number | null) => {
    const digits = raw.replace(/[^\d]/g, '');
    const next = digits === '' || Number(digits) === 0 ? null : Number(digits);
    setOverrides((prev) => {
      const copy = { ...prev };
      const key = overrideKey(optionId, age);
      if (next === original) delete copy[key];
      else copy[key] = next;
      return copy;
    });
  };

  const repOptionName = result.rep ? product.options.find((o) => o.id === result.rep!.optionId)?.name : undefined;

  return (
    <>
      <section className="panel controls" aria-label="계산 조건">
        <ProductSelect product={product} onChange={changeProduct} />
        <Field
          label="대표 옵션 (상품 판매가 기준)"
          hint={result.repAuto ? '판매 중인 칸 중 가장 낮은 판매가를 자동으로 골랐어요' : '직접 고른 대표예요'}
        >
          {(id) => (
            <select
              id={id}
              className="input"
              value={rep && !result.repFellBack ? repValue(rep) : AUTO}
              onChange={(e) => {
                const v = e.target.value;
                if (v === AUTO) return setRep(null);
                const [optionId, age] = v.split('|') as [string, Age];
                setRep({ optionId, age });
              }}
            >
              <option value={AUTO}>자동 · 가장 낮은 판매가</option>
              {candidates.map((c) => (
                <option key={repValue(c.key)} value={repValue(c.key)}>
                  {c.option.name} · {AGE_LABEL[c.key.age]} · {fmtWon(c.price)}원{c.option.active ? '' : ' (판매중지)'}
                </option>
              ))}
            </select>
          )}
        </Field>
        <PercentInput label="판매 수수료율" value={feePct} onChange={onFeePct} min={0} max={30} hint="데모용 예시 값이에요" />
      </section>

      <section className="rep-strip" aria-live="polite">
        <div className="rep-strip-main">
          <span className="kicker">상품 판매가</span>
          <strong className="num rep-price">{fmtWon(result.repPrice)}원</strong>
          {result.rep && (
            <span className="rep-of">
              {repOptionName} · {AGE_LABEL[result.rep.age]}
              <span className={`badge ${result.repAuto ? 'badge-muted' : 'badge-accent'}`}>{result.repAuto ? '자동' : '직접 선택'}</span>
            </span>
          )}
        </div>
        <p className="rep-strip-help">
          이 금액을 상품 판매가로 넣고, 옵션마다 아래 <b>옵션가</b>를 추가금으로 입력하면 돼요. 옵션가를 클릭하면 숫자만 복사돼요.
        </p>
      </section>

      {result.repFellBack && (
        <p className="notice notice-warn" role="alert">
          고른 대표 칸에 판매가가 없어 자동 대표로 계산했어요.
        </p>
      )}

      <SummaryChips result={result} />

      <div className="toolbar">
        <div className="toolbar-left">
          <button
            type="button"
            className={`btn ${editing ? 'btn-accent' : 'btn-ghost'}`}
            aria-pressed={editing}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? '수정 완료' : '판매가 직접 수정'}
          </button>
          {editCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setOverrides({})}>
              ↺ 되돌리기 <span className="count">{editCount}</span>
            </button>
          )}
          {editing && <span className="toolbar-hint">바꾼 판매가로 대표·마진·옵션가가 바로 다시 계산돼요 (저장되지 않음)</span>}
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => downloadText(`option-price_${product.id}.csv`, toCsv(product, result, feePct))}
        >
          CSV 내려받기
        </button>
      </div>

      <AgeTable age="adult" result={result} editing={editing} onSale={setSale} />
      {result.hasChild && <AgeTable age="child" result={result} editing={editing} onSale={setSale} />}
    </>
  );
}

function SummaryChips({ result }: { result: CalcResult }) {
  const { summary, hasChild } = result;
  const lossTotal = summary.loss.adult + summary.loss.child;
  const items = [
    {
      tone: lossTotal ? 'neg' : 'ok',
      label: '역마진',
      value: lossTotal ? `${hasChild ? `성인 ${summary.loss.adult} · 아동 ${summary.loss.child}` : `${summary.loss.adult}`}건` : '없음',
    },
    { tone: summary.negative ? 'warn' : 'ok', label: '대표보다 싼 옵션', value: summary.negative ? `${summary.negative}건` : '없음' },
    { tone: summary.noCost ? 'warn' : 'ok', label: '원가 미입력', value: summary.noCost ? `${summary.noCost}칸` : '없음' },
    { tone: 'muted', label: '판매 중지', value: `${summary.inactive}건` },
  ];
  return (
    <ul className="chips" aria-label="점검 요약">
      {items.map((i) => (
        <li key={i.label} className={`chip chip-${i.tone}`}>
          <span className="chip-label">{i.label}</span>
          <span className="chip-value">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

function AgeTable({
  age,
  result,
  editing,
  onSale,
}: {
  age: Age;
  result: CalcResult;
  editing: boolean;
  onSale: (optionId: string, age: Age, raw: string, original: number | null) => void;
}) {
  return (
    <section className="panel table-panel" aria-labelledby={`t-${age}`}>
      <h2 id={`t-${age}`} className="table-title">
        {AGE_LABEL[age]}
      </h2>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col" className="col-name">
                옵션
              </th>
              <th scope="col">원가</th>
              <th scope="col">수수료</th>
              <th scope="col">판매가</th>
              <th scope="col">마진</th>
              <th scope="col" className="col-option">
                옵션가
              </th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <OptionRow key={row.option.id} row={row} age={age} result={result} editing={editing} onSale={onSale} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function OptionRow({
  row,
  age,
  result,
  editing,
  onSale,
}: {
  row: Row;
  age: Age;
  result: CalcResult;
  editing: boolean;
  onSale: (optionId: string, age: Age, raw: string, original: number | null) => void;
}) {
  const c = row.cells[age];
  const isRepCell = row.isRep && result.rep?.age === age;
  const negHere = row.isNegative && result.rep?.age === age;
  const original = row.option.sale[age];
  const edited = c.originalSale !== undefined;

  return (
    <tr className={`${row.option.active ? '' : 'is-inactive'}${isRepCell ? ' is-rep' : ''}`}>
      <th scope="row" className="col-name">
        <span className="opt-name">{row.option.name}</span>
        <span className="opt-badges">
          {row.isRep && <span className="badge badge-accent">대표</span>}
          {!row.option.active && <span className="badge badge-muted">판매중지</span>}
          {c.verdict === 'loss' && <span className="badge badge-neg">역마진</span>}
          {negHere && <span className="badge badge-warn">대표보다 쌈</span>}
        </span>
        {row.option.note && <span className="opt-note">{row.option.note}</span>}
      </th>
      <td className="num">{c.cost === null ? <span className="muted-cell">{c.sale === null ? '—' : '미입력'}</span> : fmtWon(c.cost)}</td>
      <td className="num">{fmtWon(c.fee)}</td>
      <td className="num">
        {editing ? (
          <input
            className={`sale-input${edited ? ' is-edited' : ''}`}
            inputMode="numeric"
            value={c.sale === null ? '' : String(c.sale)}
            placeholder="없음"
            aria-label={`${row.option.name} ${AGE_LABEL[age]} 판매가`}
            onChange={(e) => onSale(row.option.id, age, e.target.value, original)}
          />
        ) : (
          <>
            {fmtWon(c.sale)}
            {edited && <s className="was">{fmtWon(c.originalSale)}</s>}
          </>
        )}
      </td>
      <td className="num">
        {c.verdict === 'unknown' ? (
          <span className="muted-cell">{c.sale === null ? '—' : '판정 불가'}</span>
        ) : (
          <span className={`margin margin-${c.verdict}`}>
            {fmtSigned(c.margin)} <small>({fmtPct(c.marginPct)})</small>
          </span>
        )}
      </td>
      <td className="col-option">
        {isRepCell ? (
          <span className="rep-mark">대표 (기준)</span>
        ) : (
          <CopyValue value={c.optionPrice} signed label={`${row.option.name} ${AGE_LABEL[age]} 옵션가`} />
        )}
      </td>
    </tr>
  );
}
