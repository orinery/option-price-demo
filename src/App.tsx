import { useEffect, useState } from 'react';
import { DEFAULT_FEE_PCT, DEFAULT_TARGET_MARGIN_PCT, PRODUCTS, type Product } from './data/products';
import OptionPricePage from './pages/OptionPricePage';
import TargetMarginPage from './pages/TargetMarginPage';

type Tab = 'option-price' | 'target-margin';

const TABS: { id: Tab; label: string; desc: string }[] = [
  { id: 'option-price', label: '옵션가 계산', desc: '대표 판매가 기준 옵션별 추가금과 마진' },
  { id: 'target-margin', label: '목표 마진 판매가', desc: '목표 마진율을 맞추는 판매가 역산' },
];

const tabFromHash = (): Tab => (window.location.hash === '#/target-margin' ? 'target-margin' : 'option-price');

type Theme = 'light' | 'dark';

const initialTheme = (): Theme => {
  const saved = localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [product, setProduct] = useState<Product>(PRODUCTS[0]!);
  const [feePct, setFeePct] = useState(DEFAULT_FEE_PCT);
  const [targetPct, setTargetPct] = useState(DEFAULT_TARGET_MARGIN_PCT);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const current = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <div className="demo-banner" role="note">
        <div className="container">
          <span className="badge badge-demo">DEMO</span>
          모든 상품·가격·수수료는 데모용 <b>가상 데이터</b>예요. 실무에서 쓰던 사내 도구를 같은 계산 규칙으로 다시 만들었어요.
        </div>
      </div>

      <header className="header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              ±
            </span>
            <div>
              <h1 className="brand-title">옵션가 계산기</h1>
              <p className="brand-sub mono">option price calculator</p>
            </div>
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => {
              const next = theme === 'dark' ? 'light' : 'dark';
              setTheme(next);
              localStorage.setItem('theme', next);
            }}
            aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
          >
            {theme === 'dark' ? '☀︎' : '☾'}
          </button>
        </div>
        <nav className="container tabs" aria-label="계산기 선택">
          {TABS.map((t) => (
            <a key={t.id} href={`#/${t.id}`} className={`tab${t.id === tab ? ' is-active' : ''}`} aria-current={t.id === tab ? 'page' : undefined}>
              {t.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="container main">
        <p className="page-desc">{current.desc}</p>
        {tab === 'option-price' ? (
          <OptionPricePage product={product} onProduct={setProduct} feePct={feePct} onFeePct={setFeePct} />
        ) : (
          <TargetMarginPage
            product={product}
            onProduct={setProduct}
            feePct={feePct}
            onFeePct={setFeePct}
            targetPct={targetPct}
            onTargetPct={setTargetPct}
          />
        )}
      </main>

      <footer className="footer container">
        <p>
          실무 버전은 Python · Streamlit으로 만든 사내 도구이고, 이 데모는 React · TypeScript로 다시 만들었어요.
        </p>
        <p>
          <a href="https://www.orinery.com/#projects" target="_blank" rel="noreferrer">
            포트폴리오로 돌아가기 ↗
          </a>
        </p>
      </footer>
    </>
  );
}
