import React, { useLayoutEffect, useMemo, useState } from 'react';
import { TRAITS, TRAIT_NAMES, profileFromFields, reverseField, parsePercentile } from './model.js';
import { MODES } from './regression.js';
import { Method } from './Research.jsx';
import Results from './Results.jsx';

const EXAMPLE = ['62', '41', '74', '55', '88'];
const EMPTY = Array(5).fill('');
const THEME_KEY = 'life-success-profile-match-app2-theme';

function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch { return 'light'; }
  });
  const dark = theme === 'dark';
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#10232e' : '#ffffff');
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Optional preference */ }
  }, [theme, dark]);
  return <button className="outline theme" aria-label="Dark appearance" aria-pressed={dark}
    title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setTheme(dark ? 'light' : 'dark')}>
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></> : <path d="M20.5 14A8.6 8.6 0 0 1 10 3.5 8.6 8.6 0 1 0 20.5 14Z" />}
    </svg>
  </button>;
}

const reversed = fields => [reverseField(fields[0]), ...fields.slice(1)];
const decimal = text => text.replace(/^(\d*),(\d+)$/, '$1.$2');

function Percentiles({ example, setExample, fields, update, polarity, flip, profile }) {
  const [touched, setTouched] = useState([]);
  const reset = () => {
    setTouched([]);
    update(example ? (polarity === 'ES' ? EXAMPLE : reversed(EXAMPLE)) : EMPTY);
    if (!example) document.getElementById('trait-ES').focus();
  };
  function paste(event) {
    const raw = event.clipboardData.getData('text').trim();
    const parts = raw.split(/[;\s]+/);
    const values = parts.length === 5 ? parts.map(decimal) : raw.split(/\s*,\s*/);
    if (values.length !== 5 || values.some(text => parsePercentile(text).error)) return;
    event.preventDefault();
    update(values);
  }
  const done = fields.filter(text => !parsePercentile(text).error).length;
  return <section className="inputs" aria-labelledby="inputs-heading">
    <div className="heading">
      <h2 id="inputs-heading">Big Five percentiles</h2>
      <div className="actions">
        <div className="segment" role="group" aria-label="Profile source">
          {[true, false].map(value => <button key={String(value)} aria-pressed={example === value}
            onClick={() => { setTouched([]); setExample(value); }}>{value ? 'Example' : 'My profile'}</button>)}
        </div>
        <button className="reset" onClick={reset}>{example ? 'Reset example' : 'Clear'}</button>
      </div>
    </div>
    <p className="small" id="percentile-help">{example
      ? 'Try these sample values or switch to My profile to enter your own.'
      : 'Use domain percentiles from one questionnaire. An 80 means the 80th percentile in its reference group.'} Type, slide or paste five values from 0 to 100.</p>
    <div className="traits">
      {fields.map((text, i) => {
        const trait = TRAITS[i];
        const name = i === 0 && polarity === 'N' ? 'Neuroticism' : TRAIT_NAMES[i];
        const { value, error } = parsePercentile(text);
        const invalid = !!error && (touched.includes(i) || text.length > 0);
        const change = next => update(fields.map((old, j) => i === j ? next : old));
        const edit = event => change(decimal(event.target.value));
        return <div key={trait} className="trait">
          {i === 0 ? <select aria-label="First trait on your report" aria-describedby="direction" value={polarity} onChange={flip}>
            <option value="ES">Emotional stability</option><option value="N">Neuroticism</option>
          </select> : <label htmlFor={'trait-' + trait}>{name}</label>}
          <input type="text" inputMode="decimal" id={'trait-' + trait} aria-label={name + ' percentile'} autoComplete="off"
            value={text} placeholder="–" aria-invalid={invalid} aria-describedby={invalid ? 'error-' + trait : 'percentile-help'}
            onChange={edit} onPaste={paste} onFocus={e => e.target.select()} onBlur={() => setTouched(old => old.includes(i) ? old : [...old, i])} />
          <input type="range" min="0" max="100" step="any" value={value ?? 50}
            aria-label={'Adjust ' + name.toLowerCase()} aria-valuetext={error ? 'No valid percentile entered' : value + ' percentile'}
            className={error ? 'unset' : ''} style={{'--value': (value ?? 0) + '%'}}
            onChange={event => change(String(Math.round(event.target.valueAsNumber)))}
            onClick={() => { if (error) change('50'); }}
            onKeyDown={event => {
              const step = { ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1, PageUp:10, PageDown:-10 }[event.key];
              if (!step) return;
              event.preventDefault();
              const next = Math.min(100, Math.max(0, (value ?? 50) + step));
              change(String(+next.toFixed(10)));
            }} />
          {invalid && <span className="error" id={'error-' + trait}>{error}</span>}
        </div>;
      })}
    </div>
    <div className="input-note small">
      <span id="direction">{polarity === 'N' ? 'Emotional stability = 100 − Neuroticism. ' : ''}Switching the first trait reverses its percentile and keeps the same profile.</span>
      <span role="status" className={done === 5 ? 'complete' : ''}>{example ? 'Example' : 'My profile'} · {done}/5 entered</span>
    </div>
    {profile.clipped?.length > 0 && <p className="error" role="status">For calculation only, values outside 0.5–99.5 are capped at those limits for {profile.clipped.map(i => !i && polarity === 'N' ? 'Neuroticism' : TRAIT_NAMES[i]).join(', ')}.</p>}
  </section>;
}

export default function App() {
  const [example, setExample] = useState(true);
  const [sample, setSample] = useState(EXAMPLE);
  const [personal, setPersonal] = useState(EMPTY);
  const [polarity, setPolarity] = useState('ES');
  const [method, setMethod] = useState(false);
  const [mode, setMode] = useState('shape');
  const [delta, setDelta] = useState(5);
  const fields = example ? sample : personal;
  const profile = useMemo(() => profileFromFields(fields, polarity), [fields, polarity]);
  const flip = event => {
    setSample(reversed);
    setPersonal(reversed);
    setPolarity(event.target.value);
  };

  return <main>
    <header>
      <div>
        <div className="eyebrow">Personality · Big Five</div>
        <h1>Life success profile explorer</h1>
      </div>
      <div className="actions">
        <button className="outline" aria-expanded={method} aria-controls="method" onClick={() => setMethod(!method)}>
          {method ? 'Back to profiles' : 'Research & method'}
        </button>
        <ThemeToggle />
      </div>
    </header>
    <p className="lead">Compare a Big Five profile with patterns linked to ten forms of success. Similarity cannot predict how well someone will do.</p>
    <div id="method" hidden={!method}><Method /></div>
    <div hidden={method}>
      <Percentiles example={example} setExample={setExample} fields={fields} update={example ? setSample : setPersonal}
        polarity={polarity} flip={flip} profile={profile} />
      {profile.z ? <>
        <fieldset className="modes">
          <legend className="sr-only">Comparison view</legend>
          <div>{Object.entries(MODES).map(([key, value]) => <label key={key} className={mode === key ? 'selected' : ''}>
            <input type="radio" name="comparison" checked={mode === key} value={key} onChange={() => setMode(key)} />
            {value.name}
          </label>)}</div>
        </fieldset>
        <Results key={String(example)} profile={profile} mode={mode} delta={delta} setDelta={setDelta} example={example} />
      </> : <section role="status" className="empty">
        <h2>{profile.status === 'invalid' ? 'Check the highlighted values' : 'Enter all five percentiles to compare profiles'}</h2>
        <p>Use percentiles from the same reference group. The comparison updates automatically once all five values are valid.</p>
        <p className="small">Only have raw test scores? Check your questionnaire report for percentile ranks or explore the example instead.</p>
      </section>}
    </div>
    <footer>
      <p>Wilmot, Wiernik &amp; Ones (2025) · 148 research variables · 10 forms of success · 3 families</p>
      <p>Entries stay in this tab. Only the appearance setting is saved.</p>
    </footer>
  </main>;
}
