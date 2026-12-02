import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { SCREENS } from './screens';

// Edge-case mocks: /mock.html lists them, /mock.html?s=<id> draws one at phone size.
// Dev only (vite serves it; the production build only bundles index.html). No API calls.
function Index() {
  document.body.dataset.page = 'account';
  return (
    <main className="mx-auto flex max-w-[640px] flex-col gap-lg px-md py-xl">
      <h1 className="text-[34px] font-light tracking-[-0.5px]">Q edge cases</h1>
      <ol className="flex flex-col gap-md">
        {SCREENS.map((s, i) => (
          <li key={s.id} className="flex flex-col gap-xs">
            <a href={`?s=${s.id}`} className="text-lg font-medium text-[var(--label)]">{i + 1}. {s.title}</a>
            <p className="text-sm text-[var(--fg-2)]">{s.scenario}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}

const id = new URLSearchParams(location.search).get('s');
const screen = SCREENS.find((s) => s.id === id);
createRoot(document.getElementById('root')!).render(<StrictMode>{screen ? screen.render() : <Index />}</StrictMode>);
