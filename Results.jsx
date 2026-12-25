import React, { useMemo, useState } from 'react';
import { TRAIT_NAMES } from './model.js';
import { MODES, profileElevation, rankForMode, sensitivityForMode, formatScore } from './regression.js';
import { ClusterDetails } from './Research.jsx';

const position = (start, end) => start === end ? start : start + '–' + end;
const point = (value, limit) => (50 + 50 * value / limit) + '%';
const descriptions = {
  shape: 'The correlation (r) compares relative peaks and dips across five traits. +1 means the same shape, 0 no linear alignment and −1 opposite shapes.',
  elevation: 'This component uses only the average level of the five traits. Each research variable gives that level a different weight.',
  combined: 'The model adds the level and weighted pattern components. The pattern term reflects the size of trait differences, unlike shape similarity.',
};

function Axis({ limit, precision = 0 }) {
  const end = limit.toFixed(precision);
  return <span className="axis" aria-hidden="true"><span>−{end}</span><span>0</span><span>+{end}</span></span>;
}

function Ranking({ rows, mode, bound, selected, select, family = false }) {
  const shape = mode === 'shape';
  const combined = mode === 'combined';
  return <section className={'ranking' + (combined ? ' combined' : '')}>
    <h2>{family ? 'Three broader families' : 'Ten forms of success'}</h2>
    <p className="small">{family
      ? 'Each family includes all its research variables with equal weight. Its position can differ from that of any one form.'
      : 'Select a row to compare traits and explore the research.'}</p>
    <div className="rank-row column-labels" id={family ? 'family-columns' : 'form-columns'}>
      <span>Rank</span><span>{family ? 'Family' : 'Form'}</span>
      <Axis limit={bound} precision={shape ? 0 : 1} />
      {combined && <><span>Level</span><span>Pattern</span></>}
      <span>{shape ? 'r' : combined ? 'Total' : 'Level'}</span>
    </div>
    {rows.map(row => {
      const start = point(Math.min(0, row.score), bound);
      const width = Math.abs(row.score) / bound * 50 + '%';
      return <button key={row.id} className="rank-row" aria-pressed={selected === row.id}
        aria-describedby={family ? 'family-columns' : 'form-columns'}
        aria-controls="comparison" onClick={() => select(row.id)}>
        <span className="rank">{position(row.rankStart, row.rankEnd)}</span>
        <span className="rank-name">{row.name}</span>
        <span className="track" aria-hidden="true">
          <span className={row.score < 0 ? 'negative' : ''} style={{left:start, width}} />
        </span>
        {combined && <><span className="part"><span>Level </span>{formatScore(row.elevation,mode)}</span>
          <span className="part"><span>Pattern </span>{formatScore(row.pattern,mode)}</span></>}
        <strong className="score">{formatScore(row.score,mode)}</strong>
      </button>;
    })}
  </section>;
}

// With five coordinates, deviations in within-vector SD units are bounded by ±√(5−1).
// The paired dots show both inputs to Pearson r on a common scale, never raw β* against z.
function relative(values) {
  const spread = Math.hypot(...values) / Math.sqrt(values.length);
  return values.map(value => value / spread);
}

function TraitChart({ profile, row, example }) {
  const shape = !!row;
  const values = shape ? relative(profile.centered) : profile.z;
  const weights = shape ? relative(row.pattern) : null;
  const limit = shape ? 2 : 3;
  const label = example ? 'Example' : 'Profile';
  return <figure className={'traits-chart' + (shape ? ' paired' : '')}>
    <figcaption>{shape ? 'Relative shape' : 'Trait levels'} <span>{shape ? 'Within each series, in SDs' : 'Normal scores (z)'}</span></figcaption>
    <div className="plot-row column-labels">
      <span>Trait</span><Axis limit={limit} />
      <span><i className="dot" />{label}</span>
      {shape && <span><i className="diamond" />Study</span>}
    </div>
    {TRAIT_NAMES.map((name, i) => <div className="plot-row" key={name}>
      <span>{name}</span>
      <span className="track" aria-hidden="true">
        <i className="dot" style={{left:point(values[i], limit)}} />
        {shape && <i className="diamond" style={{left:point(weights[i], limit)}} />}
      </span>
      <span className="observed">{formatScore(values[i])}</span>
      {shape && <span className="research">{formatScore(weights[i])}</span>}
    </div>)}
    <p className="small">{shape
      ? 'Zero marks each series’ mean. Distances are in standard deviations of that series. The diamonds show research weights, not target percentiles.'
      : 'Zero corresponds to the 50th percentile for each trait. Neuroticism is reversed to emotional stability.'}</p>
  </figure>;
}

function Elevation({ profile }) {
  return <div className="level">
    <div className="heading"><h3>Overall level (elevation)</h3><strong>{formatScore(profileElevation(profile),'combined')}</strong></div>
    <p className="small">Mean of the five normal scores, using emotional stability. Zero is the reference midpoint. This level has no effect on shape similarity.</p>
    <details className="coordinates">
      <summary>See the five scores</summary>
      <table>
        <thead><tr><th scope="col">Trait</th><th scope="col">Normal score</th><th scope="col">Difference from mean</th></tr></thead>
        <tbody>{TRAIT_NAMES.map((name,i) => <tr key={name}>
          <th scope="row">{name}</th><td>{formatScore(profile.z[i],'combined')}</td><td>{formatScore(profile.centered[i],'combined')}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </div>;
}

function focusSection(element) {
  element.focus({preventScroll:true});
  element.scrollIntoView({block:'start'});
}

function Comparison({ row, ranked, profile, example, mode, setSelected }) {
  const shape = mode === 'shape';
  const members = ranked.clusters.filter(item => item.meta === row.name);
  return <aside id="comparison" tabIndex="-1" aria-label="Selected profile comparison">
    <div className="heading">
      <select aria-label="Compare with" value={row.id} onChange={event => setSelected(event.target.value)}>
        {['clusters','families'].map(group => <optgroup key={group} label={group === 'clusters' ? 'Forms of success' : 'Families'}>
          {ranked[group].map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </optgroup>)}
      </select>
      <strong className="selected-score" aria-live="polite" aria-atomic="true">
        <span className="sr-only">{row.name}, {MODES[mode].column} </span>{shape && 'r = '}{formatScore(row.score, mode)}
      </strong>
    </div>
    <p className="definition">{row.meta && <b>{row.meta} · </b>}{row.desc || row.gloss}</p>
    {mode === 'combined' && <div className="components">
      <span>Level <b>{formatScore(row.elevation,mode)}</b></span>
      <span>Pattern <b>{formatScore(row.pattern,mode)}</b></span>
      <span>Combined <b>{formatScore(row.combined,mode)}</b></span>
    </div>}
    <TraitChart profile={profile} row={shape ? row : null} example={example} />
    <Elevation profile={profile} />
    {row.numericId ? <button className="outline inspect" onClick={() => {
      const details = document.getElementById(row.id);
      details.open = true;
      focusSection(details.querySelector('summary'));
    }}>View {row.rows.length} variables and research weights ↓</button> :
      <p className="small members">{row.rows.length} variables across {members.map(item => item.name).join(', ')}.</p>}
    <button className="return" onClick={() => focusSection(document.querySelector('.rank-row[aria-pressed=true]'))}>Back to ranking ↑</button>
  </aside>;
}

// Avoid recomputing the full scenario grid and every criterion on each slider move.
function Disclosure({ title, children, id }) {
  const [opened, setOpened] = useState(false);
  return <details className="disclosure" id={id} onToggle={event => {
    if (event.currentTarget.open) setOpened(true);
  }}>
    <summary>{title}</summary>
    {opened && children}
  </details>;
}

function Sensitivity({ ranked, profile, mode, delta, setDelta }) {
  const sensitivity = useMemo(() => sensitivityForMode(profile, delta, mode), [profile, delta, mode]);
  return <section className="sensitivity">
    <div className="heading">
      <h2>What if the inputs shift?</h2>
      <label>Change per trait
        <select value={delta} onChange={event => setDelta(Number(event.target.value))}>
          {[1,5,10].map(value => <option key={value} value={value}>±{value} percentile point{value > 1 ? 's' : ''}</option>)}
        </select>
      </label>
    </div>
    <p role="status">For {MODES[mode].name.toLowerCase()}, {sensitivity.evaluated} distinct profiles were tested, including the current one. Each trait can move up, stay the same or move down. Every combination applies to all forms and families together. {sensitivity.omitted > 0 && sensitivity.omitted + ' additional profiles had too little variation for shape comparisons and were omitted.'}</p>
    <p className="small">These ranges cover only the selected steps. They cannot tell you the probability of a change on retesting or provide confidence intervals.</p>
    <div className="scenario-grid">{['clusters','families'].map(group => <table key={group}>
      <caption>{group === 'clusters' ? 'Forms of success' : 'Families'}</caption>
      <thead><tr><th scope="col">Name</th><th scope="col">{mode === 'shape' ? 'Correlation' : 'Index'} range</th><th scope="col">Ranks</th></tr></thead>
      <tbody>{ranked[group].map(row => {
        const result = sensitivity.results[row.id];
        return <tr key={row.id}><th scope="row">{row.name}</th>
          <td>{formatScore(result.minScore,mode)} to {formatScore(result.maxScore,mode)}</td>
          <td>{position(result.bestPosition,result.worstPosition)}</td></tr>;
      })}</tbody>
    </table>)}</div>
  </section>;
}

export default function Results({ profile, mode, delta, setDelta, example }) {
  const [selected, setSelected] = useState(null);
  const ranked = useMemo(() => rankForMode(profile,mode), [profile,mode]);
  const rows = [...ranked.clusters, ...ranked.families];
  const row = rows.find(item => item.id === selected) ?? rows[0];
  const shape = mode === 'shape';
  if (!row) return <div className="flat">
    <div role="status">
      <h2>Shape comparison paused</h2>
      <p>{profile.status === 'flat' ? 'All five effective scores are equal, so a correlation is undefined.' :
        'The effective percentiles span one point or less. This display safeguard avoids ranking tiny differences.'} Switch to Elevation component or Combined model to explore the level.</p>
    </div>
    <aside><TraitChart profile={profile} example={example} /><Elevation profile={profile} /></aside>
  </div>;
  const bound = shape ? 1 : Math.max(.1, Math.ceil(Math.max(...rows.map(item => Math.abs(item.score))) * 10) / 10);
  const select = id => {
    setSelected(id);
    if (window.matchMedia('(max-width: 64rem)').matches) {
      focusSection(document.getElementById('comparison'));
    }
  };
  const shared = { mode, bound, selected:row.id, select };
  return <>
    <p className="explanation">{descriptions[mode]}{!shape && ' Indices use mean criterion SD units. Zero is the reference mean. The axis adapts to the profile.'}</p>
    <div className="layout">
      <div>
        <Ranking rows={ranked.clusters} {...shared} />
        <Ranking rows={ranked.families} family {...shared} />
        <p className="small ties">Equal displayed scores share ranks and appear alphabetically. Small differences may change with the inputs.</p>
      </div>
      <Comparison {...{ row, ranked, profile, example, mode, setSelected }} />
    </div>
    <div className="limits">
      <h3>What a match can tell you</h3>
      <p>The study grouped outcomes, not people. Across 204 modeled variables, the Big Five accounted for 8.2% of the variance on average. Most evidence was correlational. A close match cannot establish cause, predict an individual outcome or justify a hiring decision.</p>
    </div>
    <Disclosure title="How sensitive are the rankings?">
      <Sensitivity {...{ ranked, profile, mode, delta, setDelta }} />
    </Disclosure>
    <section className="evidence">
      <h2>Research behind each form</h2>
      <p>Explore the original patterns and the 148 variables grouped by Wilmot, Wiernik &amp; Ones (2025).</p>
      {ranked.clusters.map(item => <Disclosure key={item.id} id={item.id}
        title={<>{item.name} <span>{item.rows.length} variables</span></>}>
        <div className="detail-intro"><strong>{item.meta}</strong> · {item.desc}</div>
        <ClusterDetails row={item} z={profile.z} mode={mode} />
      </Disclosure>)}
    </section>
  </>;
}
