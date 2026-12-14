import { copyText } from '../lib/clipboard';
import { fmtSigned, fmtWon, signOf } from '../lib/format';
import { useToast } from './Toast';

interface Props {
  value: number | null;
  /** true 면 부호(+/−)를 붙이고 부호별 색을 쓴다 (옵션가) */
  signed?: boolean;
  /** 접근성 라벨 앞부분, 예: "19:00 출발 성인 옵션가" */
  label: string;
}

/** 클릭하면 숫자만(쉼표·부호 기호 없이) 복사되는 값 상자. 오픈마켓 입력칸에 바로 붙여 넣는 용도. */
export default function CopyValue({ value, signed = false, label }: Props) {
  const toast = useToast();

  if (value === null) {
    return <span className="copy-value is-none">—</span>;
  }

  const text = String(value);
  const display = signed ? fmtSigned(value) : fmtWon(value);
  const sign = signed ? signOf(value) : 'plain';

  return (
    <button
      type="button"
      className={`copy-value is-${sign}`}
      onClick={async () => {
        const ok = await copyText(text);
        toast(ok ? `${text} 복사됨` : '복사하지 못했어요');
      }}
      aria-label={`${label} ${display} 복사`}
      title="클릭해서 복사"
    >
      <span className="num">{display}</span>
      <svg className="copy-icon" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="5" y="5" width="8.5" height="8.5" rx="1.6" />
        <path d="M3.5 10.5h-.4A1.6 1.6 0 0 1 1.5 8.9V3.1A1.6 1.6 0 0 1 3.1 1.5h5.8a1.6 1.6 0 0 1 1.6 1.6v.4" />
      </svg>
    </button>
  );
}
