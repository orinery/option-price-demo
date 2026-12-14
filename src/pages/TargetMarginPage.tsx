import { useMemo } from 'react';
import CopyValue from '../components/CopyValue';
import { PercentInput, ProductSelect } from '../components/Field';
import { AGES, AGE_LABEL, type Age, type Product } from '../data/products';
import { marginOf, targetSale } from '../lib/calc';
import { fmtPct, fmtSigned, fmtWon } from '../lib/format';

interface Props {
  product: Product;
  onProduct: (p: Product) => void;
  feePct: number;
  onFeePct: (v: number) => void;
  targetPct: number;
  onTargetPct: (v: number) => void;
}

export default function TargetMarginPage({ product, onProduct, feePct, onFeePct, targetPct, onTargetPct }: Props) {
  const options = useMemo(() => [...product.options].sort((a, b) => a.sortNo - b.sortNo), [product]);
  const ages = AGES.filter((age) => options.some((o) => o.sale[age] !== null || o.cost[age] !== null));

  return (
    <>
      <section className="panel controls" aria-label="계산 조건">
        <ProductSelect product={product} onChange={onProduct} />
        <PercentInput label="판매 수수료율" value={feePct} onChange={onFeePct} min={0} max={30} hint="데모용 예시 값이에요" />
        <PercentInput label="목표 마진율" value={targetPct} onChange={onTargetPct} min={0} max={60} hint="판매가 대비 남길 비율" />
      </section>

      <section className="rep-strip">
        <div className="rep-strip-main">
          <span className="kicker">계산식</span>
          <strong className="formula mono">목표 판매가 = ⌈ 원가 ÷ (1 − 수수료율 − 목표 마진율) ⌉</strong>
        </div>
        <p className="rep-strip-help">
          판매가를 여러 번 바꿔 보며 마진을 맞추던 일을 한 번에 역산해요. 1원 단위로 올림해서 목표보다 낮아지지 않아요.
        </p>
      </section>

      {ages.map((age) => (
        <TargetTable key={age} age={age} product={{ ...product, options }} feePct={feePct} targetPct={targetPct} />
      ))}
    </>
  );
}

function TargetTable({ age, product, feePct, targetPct }: { age: Age; product: Product; feePct: number; targetPct: number }) {
  return (
    <section className="panel table-panel" aria-labelledby={`tt-${age}`}>
      <h2 id={`tt-${age}`} className="table-title">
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
              <th scope="col">현재 판매가</th>
              <th scope="col">현재 마진</th>
              <th scope="col">목표 수수료</th>
              <th scope="col">목표 마진</th>
              <th scope="col">판매가 변화</th>
              <th scope="col" className="col-option">
                목표 판매가
              </th>
            </tr>
          </thead>
          <tbody>
            {product.options.map((o) => {
              const cost = o.cost[age];
              const sale = o.sale[age];
              if (cost === null && sale === null) return null;
              const now = marginOf(sale, cost, feePct, 2);
              const target = targetSale(cost, feePct, targetPct);
              const then = marginOf(target, cost, feePct, 2);
              const delta = target !== null && sale !== null ? target - sale : null;
              return (
                <tr key={o.id} className={o.active ? '' : 'is-inactive'}>
                  <th scope="row" className="col-name">
                    <span className="opt-name">{o.name}</span>
                    <span className="opt-badges">{!o.active && <span className="badge badge-muted">판매중지</span>}</span>
                  </th>
                  <td className="num">{cost === null ? <span className="muted-cell">미입력</span> : fmtWon(cost)}</td>
                  <td className="num">{fmtWon(sale)}</td>
                  <td className="num">
                    {now.verdict === 'unknown' ? (
                      <span className="muted-cell">—</span>
                    ) : (
                      <span className={`margin margin-${now.verdict}`}>
                        {fmtSigned(now.margin)} <small>({fmtPct(now.marginPct, 2)})</small>
                      </span>
                    )}
                  </td>
                  <td className="num">{fmtWon(then.fee)}</td>
                  <td className="num">
                    {then.verdict === 'unknown' ? (
                      <span className="muted-cell">—</span>
                    ) : (
                      <span className="margin margin-ok">
                        {fmtSigned(then.margin)} <small>({fmtPct(then.marginPct, 2)})</small>
                      </span>
                    )}
                  </td>
                  <td className="num">
                    <span className={`delta delta-${delta === null ? 'none' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'zero'}`}>
                      {delta === null ? '—' : fmtSigned(delta)}
                    </span>
                  </td>
                  <td className="col-option">
                    <CopyValue value={target} label={`${o.name} ${AGE_LABEL[age]} 목표 판매가`} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
