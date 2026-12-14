import { useEffect, useId, useState, type ReactNode } from 'react';
import { PRODUCTS, type Product } from '../data/products';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function ProductSelect({ product, onChange }: { product: Product; onChange: (p: Product) => void }) {
  return (
    <Field label="상품" hint={product.scenario}>
      {(id) => (
        <select
          id={id}
          className="input"
          value={product.id}
          onChange={(e) => onChange(PRODUCTS.find((p) => p.id === e.target.value)!)}
        >
          {PRODUCTS.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.category}] {p.name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/**
 * 퍼센트 입력. 입력 중에는 문자열을 그대로 두고(“5.” 같은 중간 상태 허용),
 * 유효한 값만 위로 올린다. 범위를 벗어나면 안내를 띄우고 계산에는 반영하지 않는다.
 */
export function PercentInput({
  label,
  value,
  onChange,
  min,
  max,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  hint?: ReactNode;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (Number(t) === value ? t : String(value)));
  }, [value]);

  const n = Number(text);
  const invalid = text.trim() === '' || !Number.isFinite(n) || n < min || n > max || !/^\d*(\.\d{0,2})?$/.test(text.trim());

  return (
    <Field label={label} hint={invalid ? `${min}~${max} 사이, 소수 둘째 자리까지 입력해 주세요` : hint}>
      {(id) => (
        <div className={`input input-suffix${invalid ? ' is-invalid' : ''}`}>
          <input
            id={id}
            inputMode="decimal"
            value={text}
            aria-invalid={invalid}
            onChange={(e) => {
              const t = e.target.value.replace(/[^\d.]/g, '');
              setText(t);
              const v = Number(t);
              if (t.trim() !== '' && Number.isFinite(v) && v >= min && v <= max && /^\d*(\.\d{0,2})?$/.test(t)) onChange(v);
            }}
          />
          <span className="suffix">%</span>
        </div>
      )}
    </Field>
  );
}
