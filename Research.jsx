import React, { useMemo, useState } from 'react';
import ResearchPatternChart from './ResearchPatternChart.jsx';
import { OBSERVED_S7 } from './data.js';
import {
  TRAITS, MIN_DISPLAY_SPAN,
  formatSimilarity, similarity,
} from './model.js';
import {
  MODES, criterionContributions,
  formatScore,
} from './regression.js';

const PAPER = 'https://doi.org/10.1037/bul0000476';
const SUPPLEMENT = 'https://supp.apa.org/psycarticles/supplemental/bul0000476/bul0000476_Supplemental_Materials.docx';
const sourceLink = (url, label) => <a href={url} target="_blank" rel="noreferrer">{label}<span className="sr-only"> (opens in a new tab)</span></a>;

export function ClusterDetails({ row, z, mode }) {
  const [showWeights, setShowWeights] = useState(false);
  const isShape = mode === 'shape';
  const variables = useMemo(() => row.rows.map(variable => {
    const contributions = isShape ? {} : criterionContributions(z,variable);
    return {...variable,...contributions,match:isShape ? similarity(z,variable.pattern) : contributions[mode]};
  }).sort((a,b) => b.match-a.match || a.name.localeCompare(b.name)),[row.rows,z,mode,isShape]);
  return <div className="cluster-details">
    <p>{row.exemplarGloss ? <><strong>{row.exemplarGloss}</strong> is a plain-language description of the paper’s exemplar, <strong>{row.exemplar}</strong>.</> : <>The paper uses <strong>{row.exemplar}</strong> as this cluster’s exemplar.</>}</p>
    <p>This cluster contains {row.rows.length} research variables in total, including its exemplar. The researchers grouped variables by similarities in their Big Five regression-weight patterns, not simply by shared subject matter. The cluster name is an interpretive label, not a single measured success scale.</p>
    {row.interpretationNote && <p>{row.interpretationNote}</p>}
    <ResearchPatternChart clusterId={row.numericId} />
    <p className="small">The variables include attitudes, behaviors or outcomes. Mean observed multiple R across them: {row.meanR.toFixed(2)}. This is a study summary, not the accuracy of your match.</p>
    {!isShape && <p className="small">Each row is calculated using its own ordinary regression coefficients. The cluster index averages these rows with equal weight. Elevation + pattern = combined before rounding; the displayed terms may differ by 0.001 due to rounding.</p>}
    <label className="checkbox-label"><input type="checkbox" checked={showWeights} onChange={event => setShowWeights(event.target.checked)} /> {isShape ? 'Show research pattern weights' : 'Show ordinary regression weights'}</label>
    {showWeights && <p className="small">{isShape ? 'β* is a regression coefficient minus the average coefficient for that variable. A negative value means below-average emphasis, not necessarily a negative overall association. Values below are centered again to remove rounding residue.' : 'β is the ordinary regression coefficient reconstructed from the observed correlations. Unlike centered β*, it retains both elevation and pattern information. The reconstruction uses the published rounded predictor matrix.'}</p>}
    <div className="table-scroll" tabIndex="0" role="region" aria-label={`${row.name} research variables`}>
      <table className="variables-table">
        <caption className="sr-only">Research variables associated with {row.name}, ordered by {MODES[mode].column.toLowerCase()}</caption>
        <thead><tr><th scope="col">Research variable · scored direction</th>
          {showWeights && TRAITS.map(trait => <th scope="col" key={trait}>{isShape ? 'β*' : 'β'} {trait}</th>)}
          {isShape ? <th scope="col">Shape similarity</th> : <><th scope="col">Elevation</th><th scope="col">Pattern</th><th scope="col">Combined</th></>}</tr></thead>
        <tbody>{variables.map(variable => <tr key={variable.sourceName}>
          <th scope="row">{variable.name}
            {variable.reverseKeyed && <span className="direction-note">Reverse-keyed in the source · coefficients already reversed</span>}
          </th>
          {showWeights && (isShape ? variable.pattern : variable.beta).map((value, i) => <td key={TRAITS[i]}>{formatScore(value,mode)}</td>)}
          {isShape ? <td>{formatSimilarity(variable.match)}</td> : <><td>{formatScore(variable.elevation,mode)}</td><td>{formatScore(variable.pattern,mode)}</td><td>{formatScore(variable.combined,mode)}</td></>}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="small">{isShape ? 'These are comparisons with associated personality patterns. They are not estimates of your level of loneliness, health, income, performance or any other listed variable.' : 'These are provisional linear model outputs in each criterion’s standardized units, assuming the research associations transfer to your profile. They have not been validated as personal forecasts; they are not probabilities or measured levels of the listed outcomes.'}</p>
  </div>;
}

export function Method() {
  return <section className="method-page" aria-labelledby="method-heading">
    <span className="eyebrow">The evidence & the interpretation</span>
    <h2 id="method-heading">A research map, used for reflection</h2>
    <p>Wilmot, Wiernik and Ones (2025) synthesized 111 meta-analyses covering 206 variables, representing more than 2.25 million participants and 3,300 studies. They grouped success variables by the personality patterns associated with them. They did not divide people into ten exclusive personality types.</p>
    <p>This explorer uses the 148 variables in the paper’s final ten clusters. Those clusters form three families. The paper also identifies variables with weak personality associations and variables mainly associated with overall trait level; neither group is part of this matching view.</p>
    <h3>Variance accounted for by the research models</h3>
    <table><caption>Study summaries across criteria, from Tables 7–8</caption><thead><tr><th scope="col">Criterion group</th><th scope="col">Mean model R²</th></tr></thead><tbody>
      <tr><th scope="row">All 204 modeled variables</th><td>8.2%</td></tr><tr><th scope="row">Attitudes</th><td>15.0%</td></tr><tr><th scope="row">Behaviors</th><td>5.0%</td></tr><tr><th scope="row">Outcomes</th><td>2.0%</td></tr>
    </tbody></table>
    <p>These are averages of the reported R² values, not the square of the average correlation. The values summarize variance statistically accounted for by the models across the broader review. They do not establish that personality caused an outcome, measure this app’s accuracy, or estimate your chance of success.</p>
    <p>Of the personality-related variance in the paper’s models, roughly 71% is associated with overall profile level and 29% with profile pattern. These are research summaries, not weights for mixing the two scores. This app offers pure shape similarity and an approximate linear model with separate elevation and pattern components.</p>

    <h3>What your score means</h3>
    <p>Your domain percentiles are converted to normal-score coordinates, with neuroticism reversed into emotional stability when needed. In Shape similarity, we compute the Pearson correlation across your five coordinates and each cluster’s mean published centered regression-weight vector. The same procedure is applied separately to the three families.</p>
    <div className="formula">similarity = corr(your five normal scores, research pattern)</div>
    <p>To draw the two shapes on one scale, we subtract each series’ mean and divide by its own standard deviation across the five traits (divisor 5). A dot at +1 is one standard deviation above the profile mean. A diamond at +1 is one standard deviation above the mean research weight. This visual rescaling leaves the correlation unchanged.</p>
    <p>A value of +1 means the same relative shape, 0 means no linear alignment of shape, and −1 means opposite shape. This is a comparison across five trait coordinates. It is not a correlation estimated across people, an outcome percentile, a success probability, or a statistical significance test.</p>
    <p>Adding the same amount to all five normal scores, or multiplying their deviations by a positive constant, leaves shape similarity unchanged. Two profiles with different overall trait levels can therefore receive the same shape match. The linear model below retains elevation and the magnitude of trait differences.</p>
    <p>The authors propose individual profile matching as an application. This specific scoring and display implementation has not been independently validated. The evidence is mostly cross-sectional and correlational. Summary statistics support the regression reconstruction, but they do not establish out-of-sample or individual-level predictive validity for these indices.</p>

    <h3>Elevation and the combined model</h3>
    <p>Your descriptive elevation is the average of the five normal-score coordinates. It is not the average of your input percentiles and is not itself a population-standardized composite. The Elevation component view shows the model component associated with that common level for each research index. The Combined model adds the criterion-specific pattern component.</p>
    <p>For each of the 148 variables, we use the observed trait–criterion correlations from the authors’ analysis workbook (INTA, INDV, INTR and INDS sheets, column r) and the observed predictor matrix C from supplemental Table S7. We solve for its ordinary regression coefficients, then decompose its score algebraically:</p>
    <div className="formula">βⱼ = C⁻¹rⱼ<br />elevationⱼ = mean(βⱼ) × sum(z)<br />patternⱼ = (βⱼ − mean(βⱼ)) · z<br />combinedⱼ = elevationⱼ + patternⱼ = βⱼ · z</div>
    <p>The pattern component is a weighted linear sum, not the Pearson shape similarity. It retains the magnitude of your trait differences. Elevation and pattern add exactly before rounding. They are not assumed to be statistically independent; no 71/29 weighting or arbitrary blend is used.</p>
    <p>Each type or family index is the equal-weight mean of its constituent criterion scores. Families average all their variables directly, so a small type does not receive the same weight as a larger type. We do not average MACPA component coefficients and apply them to a new standardized centroid.</p>
    <p>Index units are the mean of the constituent criteria’s standardized units. For example, +0.200 is an average model output of +0.200 criterion SD units relative to the model’s zero reference. It is not +0.200 standard deviations on a measured family scale, a percentile, or a success probability. The paper does not provide the criterion intercorrelations needed to standardize the composite. Equal weighting is an explicit app choice; it does not make salary, satisfaction and other criteria equivalent in value.</p>
    <p>This reconstruction is approximate: C is published to two decimal places. Across all 148 variables, the maximum absolute difference from the printed centered weights is below 0.010, and the maximum difference from printed multiple R is below 0.0065. These checks verify numerical correspondence, not personal predictive accuracy. The workbook snapshot, source mapping and audit details are retained with the app.</p>

    <h3>Reading the research weights</h3>
    <p>An ordinary regression coefficient, β, accounts for the other traits. The paper then subtracts the mean coefficient for that variable to obtain β*. For example, β = .20 and mean β = .30 produce β* = −.10, even though the ordinary coefficient is positive. A negative pattern weight means relatively less emphasis; it does not, by itself, mean that the trait harms an outcome.</p>
    <p>Shape similarity retains the published values from Tables 9–11 at two-decimal precision and centers their averages to remove rounding residue. The linear model instead uses the reconstructed ordinary coefficients described above. Twenty-one variables are reverse-keyed in the source; both the published vectors and the workbook’s analysis-sheet correlations are already reversed. Their display labels explicitly describe the lower or reduced direction.</p>

    <h3>Input conventions and sensitivity</h3>
    <p>Use domain percentiles from one questionnaire and its reference group. A percentile is your relative standing among people in that group, not the percentage of questionnaire points you obtained. Percentiles from different instruments or norm groups may not be interchangeable.</p>
    <p>Inverse-normal conversion is an approximation to a questionnaire’s standardized scores. During calculation, all percentiles below 0.5 use 0.5 and all above 99.5 use 99.5. The input values remain visible, and affected traits are flagged. This symmetric tail convention keeps rounded extremes finite and monotonic; it is not an instrument-specific norm.</p>
    <p>Exactly flat profiles have undefined shape similarity. The shape view also pauses ranking when the effective percentiles span {MIN_DISPLAY_SPAN} point or less. That is an explicit display safeguard against tiny differences, not a validated psychometric threshold. Elevation and combined model scores remain defined for flat profiles. At all five 50th percentiles, their scores are zero and all results share a display tie. At equal nonzero normal scores, the pattern component is zero but the elevation components may differ across models.</p>
    <p>The sensitivity view tests every combination of three chosen values per trait: decreased, unchanged, and increased. Duplicates at the tail limits are removed. In the shape view, profiles that fail the differentiation safeguard are counted and omitted; the linear views include them. Every scenario uses the same changed profile for all matches and the selected scoring mode. Position ranges include ties at the displayed precision: two decimals for similarity, three for the indices.</p>
    <p>These finite scenario ranges are not confidence intervals, population frequencies or retest estimates. They cover input variation only, not uncertainty in the research coefficients, questionnaire validity or the model itself.</p>

    <details className="method-detail"><summary>Research correlation matrix · observed Table S7</summary>
      <p>These are the observed intercorrelations printed in Supplemental Table S7, in ES/AG/CO/EX/OP order. The linear model uses this fixed matrix. Shape correlation does not use it. The app does not accept custom matrices or calculate theoretical population percentiles.</p>
      <div className="table-scroll" tabIndex="0" role="region" aria-label="Correlation matrix"><table><caption>Observed Big Five intercorrelations · Table S7</caption><thead><tr><th scope="col">Trait</th>{TRAITS.map(trait => <th scope="col" key={trait}>{trait}</th>)}</tr></thead>
        <tbody>{OBSERVED_S7.map((row, i) => <tr key={TRAITS[i]}><th scope="row">{TRAITS[i]}</th>{row.map((value, j) => <td key={j}>{value.toFixed(2)}</td>)}</tr>)}</tbody></table></div>
    </details>
    <h3>Sources</h3>
    <p>Wilmot, M. P., Wiernik, B. M., & Ones, D. S. (2025). <em>Mapping Domains of Life Success: Insights From Meta-Analytic Criterion Profile Analysis.</em> Psychological Bulletin, 151(6), 767–818.</p>
    <ul className="source-list"><li>{sourceLink(PAPER, 'Research paper')} · definitions, final cluster structure and Tables 9–11.</li><li>{sourceLink(SUPPLEMENT, 'APA supplemental materials')} · observed Table S7 correlations.</li><li>{sourceLink('https://osf.io/d5gqx/', 'Authors’ data and code')} · materials for reproducing the analysis.</li><li>{sourceLink('https://osf.io/zj9n7/', 'Analysis workbook')} · observed criterion correlations; snapshot retrieved 4 September 2026.</li><li>{sourceLink('https://doi.org/10.1037/bul0000504', 'Published correction')} · switches the environment labels in Figure 1; it does not report a change to the numeric cluster profiles.</li></ul>
    <p className="small">The main MACPA and cluster analyses use observed associations. Figure 5 has an inconsistent “corrected” caption; this app follows the methods and observed values in Tables 9–11. It does not claim full-precision reproduction of every figure parameter.</p>
  </section>;
}
