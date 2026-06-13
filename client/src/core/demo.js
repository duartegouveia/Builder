/**
 * @file core/demo.js — Demo data generation engine.
 *
 * Provides facilities for generating synthetic/demo data for relations:
 * - 16 statistical distribution generators (uniform, normal, lognormal, exponential,
 *   poisson, binomial, beta, gamma, weibull, pareto, cauchy, chi-squared, student-t,
 *   triangular, zipf, polynomial)
 * - Per-kind value generators (string, number, date, email, color, etc.)
 * - Custom named generator functions (person_name, company_name, city_name, country_name)
 * - Full demo relation scaffolding with 50 rows and diverse column types
 *
 * Issues / observations:
 * - `gammaVariate` with shape < 1 recurses; extreme values of shape could cause deep recursion.
 * - `cauchy` distribution can produce extreme outliers (±Infinity effectively); the NaN/Infinity
 *   guard in `generateNumberFromDistributions` handles this, but downstream consumers should
 *   still be aware of potential outlier magnitudes after clamping.
 * - `polynomial` generator normalizes output by the polynomial's actual min/max over x ∈ [0, 1]
 *   before mapping to [min, max], so arbitrary coefficients spread across the range instead of
 *   clamping to a boundary.
 * - `generateDemoRelation` destructures many `_deps` functions but `isMultiType` and
 *   `getMultiBaseType` are used without null-guards; if `_deps` is incomplete, these will throw.
 * - `generateNestedRelation` always uses `DEFAULT_REL_OPTIONS` spread but ignores any
 *   schema-level options — intentional for demo but limits fidelity.
 * - `SKIP_KINDS` correctly includes 'group' for the group att kind feature.
 * - ID uniqueness: `idCounter` pattern ensures unique IDs within a single generation call,
 *   and `generateDemoDataForEntity` scans existing items first — correct approach.
 */
import { DEFAULT_REL_OPTIONS } from './constants.js';

/** @type {Object} Module-level dependency injection container, set via `setDemoDeps`. */
let _deps = {};

/**
 * Injects external dependencies required by the demo generation module.
 * Uses a dependency-injection pattern to avoid circular imports with relation-builder.
 * @param {Object} deps - Map of dependency functions (resolveColumnKind, isAttObject, getAtt,
 *   isAuditAtt, getAuditKind, generateGuid, generateUlid, gregorianToJDN, etc.)
 */
export function setDemoDeps(deps) {
  _deps = deps;
}

/**
 * Generates a random alphabetic string of the specified length.
 * Uses uppercase and lowercase Latin letters only (no digits or symbols).
 * @param {number} [length=8] - Desired string length.
 * @returns {string} Random alphabetic string.
 */
function generateRandomString(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/** @const {string[]} Standard Lorem Ipsum word pool for sentence/paragraph generation. */
const LOREM_WORDS = ['lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate', 'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'];

/**
 * Generates a single Lorem Ipsum sentence with a random word count in [minWords, maxWords].
 * First word is capitalized; sentence ends with a period.
 * @param {number} minWords - Minimum number of words.
 * @param {number} maxWords - Maximum number of words.
 * @returns {string} A Lorem Ipsum sentence ending with '.'.
 */
function loremSentence(minWords, maxWords) {
  const count = minWords + Math.floor(Math.random() * (maxWords - minWords + 1));
  const words = [];
  for (let i = 0; i < count; i++) {
    words.push(LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)]);
  }
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return words.join(' ') + '.';
}

/**
 * Generates a Lorem Ipsum paragraph composed of multiple sentences.
 * @param {number} [sentences] - Number of sentences; defaults to random 2–4.
 * @returns {string} A paragraph string with space-separated sentences.
 */
function loremParagraph(sentences) {
  const count = sentences || (2 + Math.floor(Math.random() * 3));
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(loremSentence(5, 15));
  }
  return result.join(' ');
}

/**
 * Generates a normally distributed random value using the Box-Muller transform.
 * @param {number} mean - Distribution mean.
 * @param {number} stddev - Standard deviation.
 * @returns {number} A value drawn from N(mean, stddev²).
 */
function randNormal(mean, stddev) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mean + z * stddev;
}

/**
 * Registry of statistical distribution random variate generators.
 * Each generator accepts a `params` object (distribution-specific parameters) and
 * optional `min`/`max` bounds from the attribute's number config.
 *
 * Supported distributions (16 total):
 * - uniform, normal, lognormal, exponential, poisson, binomial, beta, gamma,
 *   weibull, pareto, cauchy, chi_squared, student_t, triangular, zipf, polynomial
 *
 * Edge cases / issues:
 * - `cauchy`: Can produce extreme outliers; `tan(π * (r - 0.5))` approaches ±∞ as r → 0 or 1.
 *   Downstream `generateNumberFromDistributions` has NaN/Infinity guards.
 * - `pareto`: With very small alpha, values can be extremely large.
 * - `polynomial`: Normalises output by the polynomial's actual min/max over x in
 *   [0, 1] before mapping to [min, max], so values spread across the range instead
 *   of clamping to a boundary.
 * - `zipf`: Uses inverse-CDF method; O(N) per sample. Fine for N ≤ 100 (default).
 * - All generators that use `Math.log(1 - u)` guard `u >= 1` to avoid `log(0)`.
 *
 * @const {Object.<string, function(Object, number=, number=): number>}
 */
const DISTRIBUTION_GENERATORS = {
  uniform(params, min, max) {
    const lo = params.min != null ? params.min : (min != null ? min : 0);
    const hi = params.max != null ? params.max : (max != null ? max : 100);
    return lo + Math.random() * (hi - lo);
  },
  normal(params) {
    return randNormal(params.mean || 0, params.stddev || 1);
  },
  lognormal(params) {
    const mu = params.mu || 0;
    const sigma = params.sigma || 1;
    return Math.exp(randNormal(mu, sigma));
  },
  exponential(params) {
    const lambda = Math.max(params.lambda || 1, 0.0001);
    let u = Math.random();
    if (u >= 1) u = 0.9999;
    return -Math.log(1 - u) / lambda;
  },
  poisson(params) {
    const lambda = params.lambda || 1;
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L);
    return k - 1;
  },
  binomial(params) {
    const n = params.n || 10;
    const p = params.p || 0.5;
    let successes = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < p) successes++;
    }
    return successes;
  },
  beta(params) {
    const alpha = params.alpha || 2;
    const beta = params.beta || 5;
    const ga = gammaVariate(alpha);
    const gb = gammaVariate(beta);
    return ga / (ga + gb);
  },
  gamma(params) {
    return gammaVariate(params.shape || 2) * (params.scale || 1);
  },
  weibull(params) {
    const shape = Math.max(params.shape || 1, 0.0001);
    const scale = params.scale || 1;
    let u = Math.random();
    if (u >= 1) u = 0.9999;
    return scale * Math.pow(-Math.log(1 - u), 1 / shape);
  },
  pareto(params) {
    const alpha = Math.max(params.alpha || 1, 0.0001);
    const xmin = params.xmin || 1;
    let u = Math.random();
    if (u >= 1) u = 0.9999;
    return xmin / Math.pow(1 - u, 1 / alpha);
  },
  cauchy(params) {
    const location = params.location || 0;
    const scale = params.scale || 1;
    return location + scale * Math.tan(Math.PI * (Math.random() - 0.5));
  },
  chi_squared(params) {
    const k = params.k || 2;
    let sum = 0;
    for (let i = 0; i < k; i++) {
      const z = randNormal(0, 1);
      sum += z * z;
    }
    return sum;
  },
  student_t(params) {
    const nu = Math.max(params.nu || 5, 1);
    const z = randNormal(0, 1);
    let chi2 = 0;
    for (let i = 0; i < nu; i++) {
      const w = randNormal(0, 1);
      chi2 += w * w;
    }
    const denom = Math.sqrt(chi2 / nu);
    return denom > 0 ? z / denom : z;
  },
  triangular(params) {
    const a = params.min != null ? params.min : 0;
    const b = params.max != null ? params.max : 1;
    const c = params.mode != null ? params.mode : (a + b) / 2;
    const u = Math.random();
    const fc = (c - a) / (b - a);
    if (u < fc) {
      return a + Math.sqrt(u * (b - a) * (c - a));
    } else {
      return b - Math.sqrt((1 - u) * (b - a) * (b - c));
    }
  },
  zipf(params) {
    const s = params.s || 1;
    const N = params.N || 100;
    let sum = 0;
    for (let i = 1; i <= N; i++) sum += 1 / Math.pow(i, s);
    const r = Math.random() * sum;
    let cumulative = 0;
    for (let i = 1; i <= N; i++) {
      cumulative += 1 / Math.pow(i, s);
      if (cumulative >= r) return i;
    }
    return N;
  },
  polynomial(params, min, max) {
    const coefficients = params.coefficients || [0, 1];
    const evalPoly = (x) => {
      let y = 0;
      for (let i = 0; i < coefficients.length; i++) {
        y += coefficients[i] * Math.pow(x, i);
      }
      return y;
    };
    // Find the polynomial's actual output range over the sampling domain x in
    // [0, 1] so we can normalise to [0, 1] before mapping to [min, max]. Without
    // this, coefficient sets whose output falls outside [0, 1] get clamped to a
    // boundary, piling samples up at the edge instead of spreading them.
    let yMin = Infinity;
    let yMax = -Infinity;
    const STEPS = 100;
    for (let i = 0; i <= STEPS; i++) {
      const y = evalPoly(i / STEPS);
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    const x = Math.random();
    const y = evalPoly(x);
    const span = yMax - yMin;
    // Degenerate (constant) polynomial: spread is meaningless, sit at the midpoint.
    const normalized = span > 0 ? (y - yMin) / span : 0.5;
    const lo = min != null ? min : 0;
    const hi = max != null ? max : 100;
    return lo + normalized * (hi - lo);
  }
};

/**
 * Per-distribution parameter metadata. Drives the demo-dialog UI: which numeric
 * inputs to reveal when a distribution is chosen, their default values, and the
 * validation bounds applied to user-entered values.
 *
 * Each entry is an ordered list of parameter specs:
 * - `key`: parameter name (matches the key read by the matching DISTRIBUTION_GENERATORS fn).
 * - `default`: the generator's built-in default (kept in sync with the generators above).
 * - `min`/`max` (optional): inclusive validation bounds for user input.
 * - `integer` (optional): true when the value must be a whole number.
 * - `array` (optional): true when the value is a comma-separated list of numbers
 *   (currently only `polynomial.coefficients`).
 *
 * The i18n label for each parameter is resolved by the UI from `relation.demo.param_<key>`.
 *
 * @const {Object.<string, Array<{key:string, default:(number|number[]), min?:number, max?:number, integer?:boolean, array?:boolean}>>}
 */
const DISTRIBUTION_PARAMS = {
  uniform: [
    { key: 'min', default: 0 },
    { key: 'max', default: 100 }
  ],
  normal: [
    { key: 'mean', default: 0 },
    { key: 'stddev', default: 1, min: 0 }
  ],
  lognormal: [
    { key: 'mu', default: 0 },
    { key: 'sigma', default: 1, min: 0 }
  ],
  exponential: [
    { key: 'lambda', default: 1, min: 0.0001 }
  ],
  poisson: [
    { key: 'lambda', default: 1, min: 0.0001 }
  ],
  binomial: [
    { key: 'n', default: 10, min: 1, integer: true },
    { key: 'p', default: 0.5, min: 0, max: 1 }
  ],
  beta: [
    { key: 'alpha', default: 2, min: 0.0001 },
    { key: 'beta', default: 5, min: 0.0001 }
  ],
  gamma: [
    { key: 'shape', default: 2, min: 0.0001 },
    { key: 'scale', default: 1, min: 0.0001 }
  ],
  weibull: [
    { key: 'shape', default: 1, min: 0.0001 },
    { key: 'scale', default: 1, min: 0.0001 }
  ],
  pareto: [
    { key: 'alpha', default: 1, min: 0.0001 },
    { key: 'xmin', default: 1, min: 0.0001 }
  ],
  cauchy: [
    { key: 'location', default: 0 },
    { key: 'scale', default: 1, min: 0.0001 }
  ],
  chi_squared: [
    { key: 'k', default: 2, min: 1, integer: true }
  ],
  student_t: [
    { key: 'nu', default: 5, min: 1, integer: true }
  ],
  triangular: [
    { key: 'min', default: 0 },
    { key: 'max', default: 1 },
    { key: 'mode', default: 0.5 }
  ],
  zipf: [
    { key: 's', default: 1, min: 0.0001 },
    { key: 'N', default: 100, min: 1, integer: true }
  ],
  polynomial: [
    { key: 'coefficients', default: [0, 1], array: true }
  ]
};

/**
 * Generates a Gamma-distributed random variate using the Marsaglia-Tsang method.
 * For shape < 1, uses the identity: Gamma(a) = Gamma(a+1) * U^(1/a).
 * Contains an infinite loop with rejection sampling — always terminates in practice
 * but has no explicit iteration cap.
 * @param {number} shape - Shape parameter (k or α). Must be > 0.
 * @returns {number} A Gamma(shape, 1) variate (scale=1).
 */
function gammaVariate(shape) {
  if (shape < 1) {
    return gammaVariate(shape + 1) * Math.pow(Math.random(), 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x, v;
    do {
      x = randNormal(0, 1);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = Math.random();
    if (u < 1 - 0.0331 * (x * x) * (x * x)) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

/**
 * Generates a numeric value for an attribute using its configured statistical distributions.
 * If no distributions are configured, falls back to uniform random in [min, max] (default [0, 1000]).
 * Applies min/max clamping and decimal rounding from the attribute's `.number` config.
 *
 * Pattern: Weighted random selection among multiple configured distributions,
 * then delegates to the matching generator in `DISTRIBUTION_GENERATORS`.
 *
 * Guards: Checks for NaN/Infinity after generation and falls back to uniform if detected.
 *
 * @param {Object} att - The attribute definition, expected to have `.number` (min, max,
 *   decimal_units) and `.demo_data_distributions` (array of {type, params, weight}).
 * @returns {{input: string, value: number, error: null}} Number result object matching
 *   the number-kind value format used throughout the system.
 */
export function generateNumberFromDistributions(att) {
  const numCfg = att.number || {};
  const min = numCfg.min;
  const max = numCfg.max;
  const decimals = numCfg.decimal_units;
  const distributions = att.demo_data_distributions;

  let value;

  if (!distributions || !Array.isArray(distributions) || distributions.length === 0) {
    const lo = min != null ? min : 0;
    const hi = max != null ? max : 1000;
    value = lo + Math.random() * (hi - lo);
  } else {
    let totalWeight = 0;
    for (const d of distributions) totalWeight += (d.weight || 1);

    let r = Math.random() * totalWeight;
    let chosen = distributions[0];
    for (const d of distributions) {
      r -= (d.weight || 1);
      if (r <= 0) { chosen = d; break; }
    }

    const gen = DISTRIBUTION_GENERATORS[chosen.type];
    if (gen) {
      value = gen(chosen.params || {}, min, max);
    } else {
      const lo = min != null ? min : 0;
      const hi = max != null ? max : 1000;
      value = lo + Math.random() * (hi - lo);
    }
  }

  if (!isFinite(value) || isNaN(value)) {
    const lo = min != null ? min : 0;
    const hi = max != null ? max : 1000;
    value = lo + Math.random() * (hi - lo);
  }

  if (min != null && value < min) value = min;
  if (max != null && value > max) value = max;

  if (decimals != null) {
    value = parseFloat(value.toFixed(decimals));
  }

  return { input: String(value), value: value, error: null };
}

/**
 * Number of standard deviations used to approximate the "practical" spread of a
 * statistical distribution. With ±3σ, roughly 99.7% of a normal distribution's
 * mass lies inside the estimated range, so if a column bound falls within this
 * window a non-trivial share of generated values would be clamped to it.
 * @const {number}
 */
const SPREAD_SIGMAS = 3;

/**
 * Coerces a value to a finite number, returning a fallback when it is missing,
 * non-numeric, or non-finite.
 * @param {*} v - Candidate value.
 * @param {number} fallback - Value to use when `v` is not a finite number.
 * @returns {number}
 */
function finiteNum(v, fallback) {
  return (typeof v === 'number' && isFinite(v)) ? v : fallback;
}

/**
 * Builds a `{lo, hi}` practical-range estimate from a mean and standard deviation,
 * optionally clamped to physical bounds the distribution can never cross
 * (e.g. 0 for non-negative distributions, or 1 for the beta distribution).
 * @param {number} mean - Distribution mean.
 * @param {number} sd - Distribution standard deviation (non-negative).
 * @param {number|null} [physMin=null] - Hard lower bound, or null if unbounded below.
 * @param {number|null} [physMax=null] - Hard upper bound, or null if unbounded above.
 * @returns {{lo:number, hi:number}}
 */
function spreadFromMoments(mean, sd, physMin = null, physMax = null) {
  const half = SPREAD_SIGMAS * Math.abs(sd);
  let lo = mean - half;
  let hi = mean + half;
  if (physMin != null && lo < physMin) lo = physMin;
  if (physMax != null && hi > physMax) hi = physMax;
  return { lo, hi };
}

/**
 * Estimates a practical `{lo, hi}` value range for each statistical distribution
 * (those without an explicit `min`/`max` parameter). The estimate is based on the
 * closed-form mean and standard deviation of the distribution, taken out to
 * `±SPREAD_SIGMAS` and clamped to any hard physical bounds.
 *
 * Distributions with undefined/heavy-tailed moments (`cauchy`, `pareto`) or whose
 * generated range already tracks the column bounds (`polynomial`) are intentionally
 * omitted, so they produce no estimated warning.
 *
 * @const {Object.<string, function(Object): ({lo:number, hi:number}|null)>}
 */
const DISTRIBUTION_SPREAD_ESTIMATORS = {
  normal(p) {
    return spreadFromMoments(finiteNum(p.mean, 0), finiteNum(p.stddev, 1));
  },
  lognormal(p) {
    const mu = finiteNum(p.mu, 0);
    const sigma = Math.abs(finiteNum(p.sigma, 1));
    return { lo: Math.exp(mu - SPREAD_SIGMAS * sigma), hi: Math.exp(mu + SPREAD_SIGMAS * sigma) };
  },
  exponential(p) {
    const lambda = Math.max(finiteNum(p.lambda, 1), 1e-9);
    const mean = 1 / lambda;
    return spreadFromMoments(mean, mean, 0);
  },
  gamma(p) {
    const shape = Math.max(finiteNum(p.shape, 2), 1e-9);
    const scale = finiteNum(p.scale, 1);
    const mean = shape * scale;
    const sd = Math.sqrt(shape) * Math.abs(scale);
    return spreadFromMoments(mean, sd, scale >= 0 ? 0 : null, scale >= 0 ? null : 0);
  },
  weibull(p) {
    const shape = Math.max(finiteNum(p.shape, 1), 1e-9);
    const scale = Math.max(finiteNum(p.scale, 1), 1e-9);
    const g1 = gammaFunction(1 + 1 / shape);
    const g2 = gammaFunction(1 + 2 / shape);
    const mean = scale * g1;
    const variance = scale * scale * (g2 - g1 * g1);
    return spreadFromMoments(mean, Math.sqrt(Math.max(variance, 0)), 0);
  },
  poisson(p) {
    const lambda = Math.max(finiteNum(p.lambda, 1), 0);
    return spreadFromMoments(lambda, Math.sqrt(lambda), 0);
  },
  binomial(p) {
    const n = Math.max(finiteNum(p.n, 10), 0);
    const prob = Math.min(Math.max(finiteNum(p.p, 0.5), 0), 1);
    const mean = n * prob;
    const sd = Math.sqrt(n * prob * (1 - prob));
    return spreadFromMoments(mean, sd, 0, n);
  },
  beta(p) {
    const a = Math.max(finiteNum(p.alpha, 2), 1e-9);
    const b = Math.max(finiteNum(p.beta, 5), 1e-9);
    const mean = a / (a + b);
    const variance = (a * b) / ((a + b) * (a + b) * (a + b + 1));
    return spreadFromMoments(mean, Math.sqrt(variance), 0, 1);
  },
  chi_squared(p) {
    const k = Math.max(finiteNum(p.k, 2), 0);
    return spreadFromMoments(k, Math.sqrt(2 * k), 0);
  },
  student_t(p) {
    const nu = Math.max(finiteNum(p.nu, 5), 1);
    // Variance = nu/(nu-2) for nu > 2; heavy-tailed below that, so widen conservatively.
    const variance = nu > 2 ? nu / (nu - 2) : nu + 2;
    return spreadFromMoments(0, Math.sqrt(variance));
  },
  zipf(p) {
    const N = Math.max(finiteNum(p.N, 100), 1);
    return { lo: 1, hi: N };
  }
};

/**
 * Lanczos approximation of the Gamma function, used to derive the closed-form mean
 * and variance of the Weibull distribution. Accurate to ~15 significant digits for
 * the positive arguments produced by `1 + 1/shape` and `1 + 2/shape`.
 * @param {number} z - Argument (> 0 in practice).
 * @returns {number} Γ(z).
 */
function gammaFunction(z) {
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gammaFunction(1 - z));
  }
  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

/**
 * Checks whether the entered distribution parameters describe a value range that
 * falls partly or entirely outside the column's configured min/max. When they do,
 * `generateNumberFromDistributions` clamps every drawn value to the column bounds
 * (see the clamping at the end of that function), producing a useless spike at the
 * boundary. This helper backs a purely advisory inline warning in the demo dialog.
 *
 * Two checking modes are used:
 * - **Explicit range** (`uniform`, `triangular`): the entered `min`/`max` params
 *   define the exact generated range, so they are compared directly to the column
 *   bounds. Returned with `estimated: false`.
 * - **Estimated spread** (`normal`, `lognormal`, `exponential`, `gamma`, `weibull`,
 *   `poisson`, `binomial`, `beta`, `chi_squared`, `student_t`, `zipf`): the practical
 *   range is approximated from the distribution's closed-form moments via
 *   `DISTRIBUTION_SPREAD_ESTIMATORS` (typically mean ± `SPREAD_SIGMAS`·stddev) and a
 *   warning is raised when that window crosses a column bound. Returned with
 *   `estimated: true`.
 *
 * Distributions with undefined/heavy-tailed moments (`cauchy`, `pareto`) and
 * `polynomial` (whose range already tracks the column bounds) produce no warning.
 *
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_GENERATORS).
 * @param {Object} params - Entered parameters (e.g. `{min, max}` or `{mean, stddev}`).
 * @param {number|null|undefined} colMin - Column's `att.number.min`.
 * @param {number|null|undefined} colMax - Column's `att.number.max`.
 * @returns {{belowMin:boolean, aboveMax:boolean, colMin:(number|null), colMax:(number|null), estimated:boolean}|null}
 *   Warning descriptor, or null when nothing would be clamped.
 */
export function getDistributionRangeWarning(distribution, params, colMin, colMax) {
  if (colMin == null && colMax == null) return null;
  const p = params || {};

  let lo = null;
  let hi = null;
  let estimated = false;

  if (distribution === 'uniform' || distribution === 'triangular') {
    lo = p.min != null && isFinite(p.min) ? p.min : null;
    hi = p.max != null && isFinite(p.max) ? p.max : null;
  } else {
    const estimator = DISTRIBUTION_SPREAD_ESTIMATORS[distribution];
    if (!estimator) return null;
    const range = estimator(p);
    if (!range) return null;
    lo = isFinite(range.lo) ? range.lo : null;
    hi = isFinite(range.hi) ? range.hi : null;
    estimated = true;
  }

  if (lo == null && hi == null) return null;
  const belowMin = colMin != null && lo != null && lo < colMin;
  const aboveMax = colMax != null && hi != null && hi > colMax;
  if (!belowMin && !aboveMax) return null;
  return {
    belowMin,
    aboveMax,
    colMin: colMin != null ? colMin : null,
    colMax: colMax != null ? colMax : null,
    estimated
  };
}

/**
 * Generates a single random value appropriate for the given column type.
 * Handles primitive types (string, boolean, number, date, etc.) and nested relations.
 * Used by `generateNestedRelation` and `generateDemoRelation` for per-cell value generation.
 *
 * Note: For 'number' kind, returns the `{input, value, error}` object format.
 * For 'guid'/'ulid', depends on `_deps` functions — returns null if unavailable.
 * For 'file' and 'radio', always returns null (no meaningful demo generation).
 *
 * @param {string} type - The column kind/type string (e.g., 'string', 'date', 'email').
 * @param {Object|null} [nestedRelationSchema=null] - Schema for nested relation generation.
 * @returns {*} Generated value appropriate for the type, or null if unsupported.
 */
function generateRandomValue(type, nestedRelationSchema = null) {
  switch (type) {
    case 'boolean':
      return Math.random() > 0.5;
    case 'string':
      const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack'];
      return names[Math.floor(Math.random() * names.length)] + '_' + generateRandomString(4);
    case 'textarea':
      const lines = Math.floor(Math.random() * 3) + 1;
      let text = '';
      for (let i = 0; i < lines; i++) {
        text += 'Line ' + (i + 1) + ': ' + generateRandomString(12) + '\n';
      }
      return text.trim();
    case 'number': {
      const val = parseFloat((Math.random() * 1000).toFixed(2));
      return { input: String(val), value: val, error: null };
    }
    case 'int':
      return Math.floor(Math.random() * 1000) - 500;
    case 'float':
      return parseFloat((Math.random() * 1000 - 500).toFixed(3));
    case 'date':
      const d = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
      return d.toISOString().split('T')[0];
    case 'datetime':
      const dt = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
      return dt.toISOString().replace('T', ' ').substring(0, 19);
    case 'time':
      const h = String(Math.floor(Math.random() * 24)).padStart(2, '0');
      const m = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      const s = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      return `${h}:${m}:${s}`;
    case 'password': {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
      let pw = '';
      for (let i = 0; i < 10 + Math.floor(Math.random() * 6); i++) pw += chars[Math.floor(Math.random() * chars.length)];
      return pw;
    }
    case 'email': {
      const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'empresa.pt', 'example.org', 'mail.com'];
      const firstNames = ['ana', 'carlos', 'maria', 'jose', 'pedro', 'sofia', 'joao', 'rita', 'miguel', 'beatriz'];
      const lastNames = ['silva', 'santos', 'ferreira', 'pereira', 'oliveira', 'costa', 'rodrigues', 'martins'];
      return firstNames[Math.floor(Math.random() * firstNames.length)] + '.' + lastNames[Math.floor(Math.random() * lastNames.length)] + Math.floor(Math.random() * 100) + '@' + domains[Math.floor(Math.random() * domains.length)];
    }
    case 'tel': {
      const prefixes = ['+351 91', '+351 92', '+351 93', '+351 96', '+44 7', '+34 6', '+33 6', '+49 15'];
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      let num = '';
      for (let i = 0; i < 7; i++) num += Math.floor(Math.random() * 10);
      return prefix + num;
    }
    case 'url': {
      const sites = ['https://www.example.com', 'https://docs.empresa.pt', 'https://github.com/user/repo', 'https://pt.wikipedia.org/wiki/Artigo', 'https://www.google.com/maps', 'https://api.service.io/v2', 'https://blog.tech.org/post'];
      return sites[Math.floor(Math.random() * sites.length)] + '/' + generateRandomString(6);
    }
    case 'search': {
      const terms = ['dados científicos', 'análise estatística', 'machine learning', 'base de dados', 'inteligência artificial', 'visualização de dados', 'algoritmo genético', 'rede neural', 'processamento de texto', 'computação distribuída'];
      return terms[Math.floor(Math.random() * terms.length)];
    }
    case 'color': {
      const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#34495e', '#16a085', '#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad'];
      return colors[Math.floor(Math.random() * colors.length)];
    }
    case 'radio':
      return null;
    case 'file':
      return null;
    case 'guid':
      return _deps.generateGuid ? _deps.generateGuid() : null;
    case 'ulid':
      return _deps.generateUlid ? _deps.generateUlid() : null;
    case 'fid':
      return null;
    case 'relation':
      if (nestedRelationSchema) {
        const defaultCounter = { value: 1 };
        return generateNestedRelation(nestedRelationSchema, defaultCounter);
      }
      return null;
    default:
      return null;
  }
}

/**
 * Generates a nested relation object with 1–4 random rows for sub-table attributes.
 * Creates a complete relation structure with pot, columns, options, rel_options, and items.
 * Each row gets unique sequential IDs via the shared `idCounter`.
 *
 * Note: 10% of non-ID cells are randomly set to null to simulate sparse data.
 * Uses `DEFAULT_REL_OPTIONS` spread for rel_options — schema-level options are ignored.
 *
 * @param {Object} schema - Schema with `columns` (name→type map) and optional `options`.
 * @param {{value: number}} idCounter - Mutable counter object for sequential ID assignment.
 * @returns {Object} A complete nested relation object with generated items.
 */
function generateNestedRelation(schema, idCounter) {
  const numRows = Math.floor(Math.random() * 4) + 1; // 1-4 rows
  const columnNames = Object.keys(schema.columns);
  const columnTypes = Object.values(schema.columns);
  const items = [];
  
  for (let i = 0; i < numRows; i++) {
    const row = columnTypes.map((type, idx) => {
      const colName = columnNames[idx];
      if (type === 'id' || colName === 'id') {
        return String(idCounter.value++);
      }
      if (Math.random() < 0.1) return null; // 10% nulls
      return generateRandomValue(type);
    });
    items.push(row);
  }
  
  return {
    pot: 'relation',
    columns: schema.columns,
    options: schema.options || {},
    rel_options: { ...DEFAULT_REL_OPTIONS },
    items: items
  };
}

/**
 * Registry of named custom generator functions for the `demo_data_fn` attribute config.
 * Each function returns a realistic-looking value for its domain.
 * Referenced by name in attribute definitions (e.g., `demo_data_fn: 'person_name'`).
 *
 * Available generators: person_name, company_name, city_name, country_name.
 *
 * @const {Object.<string, function(Object=, number=, Array=, Object=): *>}
 */
const DEMO_CUSTOM_FN_REGISTRY = {
  person_name() {
    const first = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Sofia', 'João', 'Miguel', 'Rita', 'Beatriz', 'José'];
    const last = ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Sousa', 'Fernandes', 'Gonçalves', 'Gomes', 'Lopes', 'Marques', 'Alves'];
    return first[Math.floor(Math.random() * first.length)] + ' ' + last[Math.floor(Math.random() * last.length)];
  },
  company_name() {
    const prefixes = ['Global', 'Nova', 'Tech', 'Prime', 'Euro', 'Alpha', 'Beta', 'Delta', 'Smart', 'Next'];
    const suffixes = ['Systems', 'Solutions', 'Corp', 'Industries', 'Group', 'Labs', 'Tech', 'Digital', 'Services', 'Partners'];
    return prefixes[Math.floor(Math.random() * prefixes.length)] + ' ' + suffixes[Math.floor(Math.random() * suffixes.length)];
  },
  city_name() {
    const cities = ['Lisboa', 'Porto', 'Madrid', 'Paris', 'Berlin', 'London', 'Roma', 'Amsterdam', 'Bruxelas', 'Viena', 'Praga', 'Varsóvia', 'Atenas', 'Dublin', 'Copenhaga', 'Estocolmo', 'Oslo', 'Helsínquia', 'Zurique', 'Barcelona'];
    return cities[Math.floor(Math.random() * cities.length)];
  },
  country_name() {
    const countries = ['Portugal', 'Spain', 'France', 'Germany', 'Italy', 'United Kingdom', 'Netherlands', 'Belgium', 'Austria', 'Switzerland', 'Poland', 'Czech Republic', 'Greece', 'Ireland', 'Denmark', 'Sweden', 'Norway', 'Finland', 'Brazil', 'USA'];
    return countries[Math.floor(Math.random() * countries.length)];
  }
};

/**
 * Set of attribute kinds that are skipped during demo data generation.
 * These kinds either have no meaningful random value (group, lookup) or require
 * special handling outside the standard generation pipeline (association, pointer,
 * relation, file).
 * @const {Set<string>}
 */
const SKIP_KINDS = new Set(['association', 'pointer', 'relation', 'file', 'lookup', 'group']);

/**
 * Per-kind demo value generators used by `generateDemoDataForEntity`.
 * Each generator function receives (att, colIdx, row, st, idCounter) and returns
 * a value in the format expected by that kind's cell renderer.
 *
 * Covers: id, guid, ulid, fid, string, text, textarea, number, int, float,
 * boolean, checkbox, date, datetime, time, email, tel, url, color, password,
 * search, select, radio, range, html, gps, qr_code.
 *
 * Note: 'fid' always returns null — FIDs are computed by the FID engine, not generated.
 * 'number' returns `{input, value, error}` object; 'int'/'float' return raw numbers.
 *
 * @const {Object.<string, function(Object, number, Array, Object, {value:number}): *>}
 */
const DEMO_GENERATORS = {
  id(att, colIdx, row, st, idCounter) {
    return String(idCounter.value++);
  },
  guid() {
    return _deps.generateGuid ? _deps.generateGuid() : crypto.randomUUID();
  },
  ulid() {
    return _deps.generateUlid ? _deps.generateUlid() : null;
  },
  fid(att) {
    return null;
  },
  string(att) {
    return loremSentence(3, 8).slice(0, -1);
  },
  text(att) {
    return loremSentence(3, 8).slice(0, -1);
  },
  textarea(att) {
    return loremParagraph(2);
  },
  number(att) {
    return generateNumberFromDistributions(att);
  },
  int(att) {
    const numCfg = att.number || {};
    const min = numCfg.min != null ? numCfg.min : -500;
    const max = numCfg.max != null ? numCfg.max : 500;
    return Math.floor(min + Math.random() * (max - min + 1));
  },
  float(att) {
    const numCfg = att.number || {};
    const min = numCfg.min != null ? numCfg.min : -500;
    const max = numCfg.max != null ? numCfg.max : 500;
    const decimals = numCfg.decimal_units != null ? numCfg.decimal_units : 3;
    return parseFloat((min + Math.random() * (max - min)).toFixed(decimals));
  },
  boolean() {
    return Math.random() > 0.5;
  },
  checkbox() {
    return Math.random() > 0.5;
  },
  date() {
    const d = new Date(Date.now() - Math.floor(Math.random() * 365 * 2 * 24 * 60 * 60 * 1000));
    return d.toISOString().split('T')[0];
  },
  datetime() {
    const dt = new Date(Date.now() - Math.floor(Math.random() * 365 * 2 * 24 * 60 * 60 * 1000));
    return dt.toISOString().replace('T', ' ').substring(0, 19);
  },
  time() {
    const h = String(Math.floor(Math.random() * 24)).padStart(2, '0');
    const m = String(Math.floor(Math.random() * 60)).padStart(2, '0');
    const s = String(Math.floor(Math.random() * 60)).padStart(2, '0');
    return `${h}:${m}:${s}`;
  },
  email() {
    const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'empresa.pt', 'example.org', 'mail.com'];
    const firstNames = ['ana', 'carlos', 'maria', 'jose', 'pedro', 'sofia', 'joao', 'rita', 'miguel', 'beatriz'];
    const lastNames = ['silva', 'santos', 'ferreira', 'pereira', 'oliveira', 'costa', 'rodrigues', 'martins'];
    return firstNames[Math.floor(Math.random() * firstNames.length)] + '.' + lastNames[Math.floor(Math.random() * lastNames.length)] + Math.floor(Math.random() * 100) + '@' + domains[Math.floor(Math.random() * domains.length)];
  },
  tel() {
    const prefixes = ['+351 91', '+351 92', '+351 93', '+351 96', '+44 7', '+34 6', '+33 6', '+49 15'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    let num = '';
    for (let i = 0; i < 7; i++) num += Math.floor(Math.random() * 10);
    return prefix + num;
  },
  url() {
    const sites = ['https://www.example.com', 'https://docs.empresa.pt', 'https://github.com/user/repo', 'https://pt.wikipedia.org/wiki/Artigo', 'https://blog.tech.org/post'];
    return sites[Math.floor(Math.random() * sites.length)] + '/' + generateRandomString(6);
  },
  color() {
    return '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
  },
  password() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let pw = '';
    for (let i = 0; i < 12; i++) pw += chars[Math.floor(Math.random() * chars.length)];
    return pw;
  },
  search() {
    return loremSentence(2, 5).slice(0, -1);
  },
  select(att, colIdx, row, st) {
    const opts = att.options || {};
    const keys = Object.keys(opts);
    if (keys.length === 0) return null;
    return keys[Math.floor(Math.random() * keys.length)];
  },
  radio(att, colIdx, row, st) {
    const opts = att.options || {};
    const keys = Object.keys(opts);
    if (keys.length === 0) return null;
    return keys[Math.floor(Math.random() * keys.length)];
  },
  range(att) {
    const rCfg = att.range || {};
    const min = rCfg.min != null ? rCfg.min : 0;
    const max = rCfg.max != null ? rCfg.max : 100;
    return Math.round((min + Math.random() * (max - min)) * 10) / 10;
  },
  html() {
    return '<p>' + loremSentence(5, 12) + '</p>';
  },
  gps() {
    const lat = (Math.random() * 180 - 90).toFixed(6);
    const lon = (Math.random() * 360 - 180).toFixed(6);
    return `${lat}, ${lon}`;
  },
  qr_code() {
    return 'https://example.com/' + generateRandomString(8);
  }
};

/**
 * Numeric kinds whose generated value can be driven by a statistical distribution.
 * @const {Set<string>}
 */
const NUMERIC_DEMO_KINDS = new Set(['number', 'int', 'float', 'range']);

/**
 * String-like kinds whose generated value should respect length_min/length_max
 * validation and for which a named generator (DEMO_CUSTOM_FN_REGISTRY) may apply.
 * @const {Set<string>}
 */
const STRING_DEMO_KINDS = new Set(['string', 'text', 'textarea', 'search', 'html', 'password', 'email', 'tel', 'url']);

/**
 * Reference kinds that point at other records. They are not generated with random
 * values; a valid reference is produced only when resolvable, otherwise the cell
 * is left explicitly empty (null).
 * @const {Set<string>}
 */
const REFERENCE_DEMO_KINDS = new Set(['association', 'pointer', 'lookup']);

/**
 * Detects whether an attribute is derived (computed from other fields). Derived
 * attributes are NEVER generated — they are left empty so the recompute machinery
 * can fill them from the other generated fields.
 * @param {Object} att - Attribute definition.
 * @returns {boolean}
 */
function isDerivedAttDef(att) {
  return !!(att && (att.derived || att.expression || att.formula));
}

/**
 * Finds the index of the id column in a loaded entity/relation definition.
 * Tolerant of column shapes: matches the shorthand `'id'`, `{ kind: 'id' }`,
 * and `{ attribute_kind: ['id'] }`.
 * @param {Object} ent - Entity/relation object with a `columns` map.
 * @returns {number} Zero-based index of the id column, or -1 if none.
 */
function getEntityIdColumnIndex(ent) {
  if (!ent || !ent.columns) return -1;
  const colNames = Object.keys(ent.columns);
  return colNames.findIndex(n => {
    const t = ent.columns[n];
    if (t === 'id') return true;
    if (typeof t === 'object' && t !== null) {
      if (t.kind === 'id') return true;
      if (Array.isArray(t.attribute_kind) && t.attribute_kind.includes('id')) return true;
    }
    return false;
  });
}

/**
 * Returns the list of id values from a loaded target entity's records.
 * Reads the live entity from the injected `all_entities` registry (which the
 * relation builder keeps in sync with open relations, including the entity
 * currently being generated for self-references).
 * @param {string} entityName - Target entity name.
 * @returns {Array<string|number>} Existing record ids (possibly empty).
 */
function getLoadedEntityIds(entityName) {
  const all_entities = _deps.all_entities || {};
  const ent = all_entities[entityName];
  if (!ent || !ent.columns || !Array.isArray(ent.items) || ent.items.length === 0) return [];
  const idIdx = getEntityIdColumnIndex(ent);
  if (idIdx < 0) return [];
  const ids = [];
  for (const r of ent.items) {
    const v = r[idIdx];
    if (v != null && v !== '') ids.push(v);
  }
  return ids;
}

/**
 * Collects all resolvable reference candidates for a pointer/association attribute.
 * Walks each configured target/counterpart, expanding it into one candidate per
 * loaded record. Returns `null` when the attribute kind is not a reference or its
 * config is unavailable.
 * @param {string} kind - Resolved kind ('pointer' or 'association').
 * @param {Object} att - Attribute definition.
 * @returns {{candidates: Array<{entity:string, id:(string|number), cpAtt:(string|null)}>,
 *            cardMin:number, cardMax:(number|null)}|null}
 */
function collectReferenceCandidates(kind, att) {
  const candidates = [];
  let cardMin = 0;
  let cardMax = 1;
  if (kind === 'pointer') {
    const getPointerConfig = _deps.getPointerConfig;
    const cfg = getPointerConfig ? getPointerConfig(att) : null;
    if (!cfg) return null;
    cardMin = cfg.cardinality_min || 0;
    cardMax = cfg.cardinality_max === undefined ? 1 : cfg.cardinality_max;
    for (const t of (cfg.targets || [])) {
      const entity = t && t.target_entity;
      if (!entity) continue;
      for (const id of getLoadedEntityIds(entity)) candidates.push({ entity, id, cpAtt: null });
    }
  } else if (kind === 'association') {
    const getAssociationConfig = _deps.getAssociationConfig;
    const cfg = getAssociationConfig ? getAssociationConfig(att) : null;
    if (!cfg) return null;
    cardMin = cfg.cardinality_min || 0;
    cardMax = cfg.cardinality_max === undefined ? null : cfg.cardinality_max;
    for (const cp of (cfg.counterparts || [])) {
      const entity = typeof cp === 'string' ? cp : (cp && cp.counterpart_entity);
      const cpAtt = typeof cp === 'string' ? '' : (cp && cp.counterpart_association_att) || '';
      if (!entity) continue;
      for (const id of getLoadedEntityIds(entity)) candidates.push({ entity, id, cpAtt });
    }
  } else {
    return null;
  }
  return { candidates, cardMin, cardMax };
}

/**
 * Picks how many references to generate for a cell, respecting cardinality bounds
 * and the number of available candidates. Always returns at least 1 when there is
 * at least one candidate.
 * @param {number} cardMin - Minimum cardinality (may be 0).
 * @param {number|null} cardMax - Maximum cardinality (null = unbounded).
 * @param {number} available - Number of resolvable candidates.
 * @returns {number} A count in [1, available].
 */
function pickReferenceCount(cardMin, cardMax, available) {
  if (available <= 0) return 0;
  let lo = Math.max(1, cardMin || 0);
  let hi = (cardMax == null) ? Math.min(3, available) : Math.min(cardMax, available);
  if (hi < lo) hi = lo;
  if (hi > available) hi = available;
  if (lo > available) lo = available;
  if (hi < 1) hi = 1;
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

/**
 * Samples up to `n` distinct elements from `arr` without replacement.
 * @param {Array} arr - Source array (not mutated).
 * @param {number} n - Number of elements to draw.
 * @returns {Array} Up to `n` randomly chosen elements.
 */
function sampleWithoutReplacement(arr, n) {
  const copy = arr.slice();
  const out = [];
  for (let i = 0; i < n && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

/**
 * Reports whether a pointer/association attribute has at least one resolvable
 * reference (i.e., a configured target entity with loaded records). Used by the
 * UI classification to decide whether the column will be generated or skipped.
 * @param {string} kind - Resolved kind.
 * @param {Object} att - Attribute definition.
 * @returns {boolean}
 */
function referenceHasResolvableTargets(kind, att) {
  if (kind !== 'pointer' && kind !== 'association') return false;
  const collected = collectReferenceCandidates(kind, att);
  return !!(collected && collected.candidates.length > 0);
}

/**
 * Normalizes a resolved column kind into a generatable reference kind
 * ('pointer' or 'association'), or `null` when the column is not a reference.
 *
 * Association attributes resolve to the internal type 'relation' (via ATT_KIND_MAP),
 * not the literal 'association', so they are detected structurally with
 * `isAssociationAtt`. Plain nested-relation columns (no association config) are not
 * treated as references and return `null`.
 *
 * @param {string} kind - Resolved column kind/type.
 * @param {Object} att - Attribute definition.
 * @returns {('pointer'|'association'|null)}
 */
function resolveReferenceKind(kind, att) {
  if (kind === 'pointer') return 'pointer';
  if (kind === 'association') return 'association';
  if (kind === 'relation' && _deps.isAssociationAtt && _deps.isAssociationAtt(att)) return 'association';
  return null;
}

/**
 * Builds a reference cell value (nested pointer/association relation) populated with
 * valid references to real loaded records. Returns `null` when no references are
 * resolvable, so the caller leaves the cell explicitly empty.
 *
 * Pointer rows use positive auto-increment ids; association rows use negative ids
 * (the local/unsaved convention) and honor the configured column layout, including
 * the `counterpart_attribute` disambiguation column when present.
 *
 * For associations, when `myEntityName`/`myRowId` are supplied the reciprocal link
 * is mirrored back into each target record's counterpart association column, making
 * generated demo associations bidirectionally consistent (the same behavior normal
 * editing produces via `addAssociationBidirectional`). Mirroring respects
 * `counterpart_attribute` disambiguation, avoids duplicate links, and falls back
 * gracefully (no-op) when the counterpart attribute or target row can't be resolved.
 *
 * @param {string} kind - Resolved kind ('pointer' or 'association').
 * @param {Object} att - Attribute definition.
 * @param {string} [myEntityName] - Name of the entity owning the generated row (for reciprocal links).
 * @param {string} [myRowId] - Id of the generated row (for reciprocal links).
 * @param {string} [myAttName] - Name of the originating association attribute (for reciprocal disambiguation).
 * @returns {Object|null} A nested relation cell value, or `null` if unresolvable.
 */
function generateReferenceCellValue(kind, att, myEntityName, myRowId, myAttName) {
  const collected = collectReferenceCandidates(kind, att);
  if (!collected || collected.candidates.length === 0) return null;
  const count = pickReferenceCount(collected.cardMin, collected.cardMax, collected.candidates.length);
  const picks = sampleWithoutReplacement(collected.candidates, count);
  if (picks.length === 0) return null;

  if (kind === 'pointer') {
    const rel = _deps.createEmptyPointerRelation
      ? _deps.createEmptyPointerRelation()
      : { pot: 'relation', columns: { id: 'id', entity: 'string', foreign_key: 'string' }, rel_options: {}, options: {}, items: [] };
    rel.items = picks.map((p, idx) => [String(idx + 1), p.entity, String(p.id)]);
    return rel;
  }

  const rel = _deps.createEmptyAssociationRelation
    ? _deps.createEmptyAssociationRelation()
    : { pot: 'relation', columns: { id: 'id', entity: 'string', foreign_key: 'string' }, rel_options: {}, options: {}, items: [] };
  if (_deps.configureAssociationRelation) _deps.configureAssociationRelation(rel, att);
  const indices = _deps.getAssociationColumnIndices
    ? _deps.getAssociationColumnIndices(rel)
    : { id: 0, entity: 1, counterpartAttribute: -1, foreignKey: 2 };
  const colCount = Object.keys(rel.columns).length;
  rel.items = picks.map((p, idx) => {
    const item = new Array(colCount).fill('');
    if (indices.id >= 0) item[indices.id] = String(-(idx + 1));
    if (indices.entity >= 0) item[indices.entity] = p.entity;
    if (indices.counterpartAttribute >= 0) item[indices.counterpartAttribute] = p.cpAtt || '';
    if (indices.foreignKey >= 0) item[indices.foreignKey] = String(p.id);
    return item;
  });

  if (myEntityName != null && myRowId != null && myRowId !== '') {
    for (const p of picks) {
      mirrorReciprocalAssociation(p, myEntityName, String(myRowId), myAttName);
    }
  }

  return rel;
}

/**
 * Mirrors the reciprocal side of a generated association link into the target
 * record, replicating the bidirectional sync that normal editing performs.
 *
 * Locates the counterpart entity's association column — preferring the explicit
 * `counterpart_association_att` carried on the candidate (`p.cpAtt`), otherwise
 * scanning for an association attribute whose counterparts point back at
 * `myEntityName`. Finds the target row by its id column, ensures it has an
 * association cell, then appends a reciprocal item pointing back at the generated
 * row — unless an equivalent link already exists. Any unresolved step (missing
 * entity, column, or row) results in a graceful no-op.
 *
 * @param {{entity:string, id:(string|number), cpAtt:(string|null)}} p - Candidate link.
 * @param {string} myEntityName - Entity owning the generated row.
 * @param {string} myRowId - Id of the generated row.
 * @param {string} [myAttName] - Originating association attribute name (reciprocal disambiguation).
 */
function mirrorReciprocalAssociation(p, myEntityName, myRowId, myAttName) {
  const all_entities = _deps.all_entities || {};
  const counterpartJson = all_entities[p.entity];
  if (!counterpartJson || !counterpartJson.columns) return;

  const counterpartCols = Object.keys(counterpartJson.columns);
  const getAssociationConfig = _deps.getAssociationConfig;
  const isAssociationAtt = _deps.isAssociationAtt;

  let assocColIdx = -1;
  if (p.cpAtt) {
    const idx = counterpartCols.indexOf(p.cpAtt);
    if (idx >= 0) assocColIdx = idx;
  }
  if (assocColIdx < 0) {
    for (let i = 0; i < counterpartCols.length; i++) {
      const colVal = counterpartJson.columns[counterpartCols[i]];
      if (typeof colVal === 'object' && colVal !== null && isAssociationAtt && isAssociationAtt(colVal)) {
        const cfg = getAssociationConfig ? getAssociationConfig(colVal) : null;
        if (cfg && cfg.counterparts && cfg.counterparts.some(c =>
          (typeof c === 'string' ? c : (c && c.counterpart_entity)) === myEntityName)) {
          assocColIdx = i;
          break;
        }
      }
    }
  }
  if (assocColIdx < 0) return;

  const idIdx = getEntityIdColumnIndex(counterpartJson);
  if (idIdx < 0) return;
  const targetRow = (counterpartJson.items || []).find(r => String(r[idIdx]) === String(p.id));
  if (!targetRow) return;

  let targetAssoc = targetRow[assocColIdx];
  if (!targetAssoc || !targetAssoc.pot) {
    targetAssoc = _deps.createEmptyAssociationRelation
      ? _deps.createEmptyAssociationRelation()
      : { pot: 'relation', columns: { id: 'id', entity: 'string', foreign_key: 'string' }, rel_options: {}, options: {}, items: [] };
    const cpAttDef = counterpartJson.columns[counterpartCols[assocColIdx]];
    if (_deps.configureAssociationRelation) _deps.configureAssociationRelation(targetAssoc, cpAttDef);
    targetRow[assocColIdx] = targetAssoc;
  }
  if (!Array.isArray(targetAssoc.items)) targetAssoc.items = [];

  const indices = _deps.getAssociationColumnIndices
    ? _deps.getAssociationColumnIndices(targetAssoc)
    : { id: 0, entity: 1, counterpartAttribute: -1, foreignKey: 2 };

  const reciprocalCpAtt = (indices.counterpartAttribute >= 0 && myAttName) ? myAttName : '';
  const alreadyLinked = targetAssoc.items.some(item => {
    if (String(item[indices.entity]) !== myEntityName) return false;
    if (String(item[indices.foreignKey]) !== String(myRowId)) return false;
    if (indices.counterpartAttribute >= 0) {
      return String(item[indices.counterpartAttribute] || '') === String(reciprocalCpAtt || '');
    }
    return true;
  });
  if (alreadyLinked) return;

  const newId = _deps.getNextAssociationId ? _deps.getNextAssociationId(targetAssoc) : String(-(targetAssoc.items.length + 1));
  const colCount = Object.keys(targetAssoc.columns).length;
  const item = new Array(colCount).fill('');
  if (indices.id >= 0) item[indices.id] = newId;
  if (indices.entity >= 0) item[indices.entity] = myEntityName;
  if (indices.counterpartAttribute >= 0) item[indices.counterpartAttribute] = reciprocalCpAtt;
  if (indices.foreignKey >= 0) item[indices.foreignKey] = String(myRowId);
  targetAssoc.items.push(item);
}

/**
 * Returns the member descriptors of a bundle (structured) attribute definition.
 * Tolerant of shapes: prefers `att.bundle.members`, falls back to `att.object.properties`.
 * @param {Object} att - Attribute definition.
 * @returns {Array} Member descriptors (possibly empty).
 */
function getBundleMembersDef(att) {
  if (!att || typeof att !== 'object') return [];
  if (att.bundle && Array.isArray(att.bundle.members)) return att.bundle.members;
  if (att.object && Array.isArray(att.object.properties)) return att.object.properties;
  return [];
}

/** @returns {boolean} Whether the kind/att represents a bundle (structured) attribute. */
function isBundleAttDef(kind, att) {
  return kind === 'bundle' || getBundleMembersDef(att).length > 0;
}

/** @returns {string} A bundle member's name/key. */
function bundleMemberName(m) {
  if (typeof m === 'string') return m;
  if (!m || typeof m !== 'object') return '';
  return m.name || m.key || '';
}

/** @returns {string} A bundle member's data-type token (default 'string'). */
function bundleMemberKind(m) {
  if (typeof m === 'string') return 'string';
  if (!m || typeof m !== 'object') return 'string';
  let k = m.attribute_kind || m.type || m.kind;
  if (Array.isArray(k)) k = k[0];
  return k || 'string';
}

/** @returns {Array} A bundle member's own sub-members (for nested bundles). */
function bundleMemberSubMembers(m) {
  if (!m || typeof m !== 'object') return [];
  if (Array.isArray(m.members)) return m.members;
  if (Array.isArray(m.properties)) return m.properties;
  return [];
}

/**
 * Generates a structured object value for a bundle attribute, generating a value
 * for each member by its kind and recursing into nested bundles.
 *
 * When `myEntityName`/`myRowId` are supplied, association members mirror their
 * reciprocal link back into each target record (using the member name for
 * `counterpart_attribute` disambiguation), matching the two-way behavior of
 * top-level association columns. The context is threaded into nested bundles too.
 *
 * @param {Array} members - Bundle member descriptors.
 * @param {{value:number}} idCounter - Shared id counter for id members.
 * @param {string} [myEntityName] - Name of the entity owning the generated row (for reciprocal links).
 * @param {string} [myRowId] - Id of the generated row (for reciprocal links).
 * @returns {Object} Object keyed by member name.
 */
function generateBundleValue(members, idCounter, myEntityName, myRowId) {
  const obj = {};
  for (const m of members) {
    const name = bundleMemberName(m);
    if (!name) continue;
    const sub = bundleMemberSubMembers(m);
    if (sub.length > 0) {
      obj[name] = generateBundleValue(sub, idCounter, myEntityName, myRowId);
      continue;
    }
    const memberKind = bundleMemberKind(m);
    const memberAtt = (typeof m === 'object' && m) ? m : {};
    // Pointer/association members resolve to real loaded records when available,
    // matching top-level reference columns; otherwise the member is left empty.
    // Association members also mirror the reciprocal link into the target record
    // (when the owning row identity is known) so nested demo links are two-way.
    if (memberKind === 'pointer' || memberKind === 'association') {
      obj[name] = referenceHasResolvableTargets(memberKind, memberAtt)
        ? generateReferenceCellValue(memberKind, memberAtt, myEntityName, myRowId, name)
        : null;
      continue;
    }
    const gen = DEMO_GENERATORS[memberKind];
    let value = gen ? gen(memberAtt, 0, [], {}, idCounter) : null;
    // Bundle leaf inputs/storage expect a raw scalar for number/int/float members,
    // not the wrapped {input, value, error} object the number generator returns.
    if (memberKind === 'number' && value && typeof value === 'object' && 'value' in value) {
      value = value.value;
    }
    value = applyLengthConstraints(value, memberAtt, memberKind);
    obj[name] = value;
  }
  return obj;
}

/**
 * Clamps/pads a generated string value to respect length_min/length_max validation.
 * @param {*} value - Generated value.
 * @param {Object} att - Attribute definition.
 * @param {string} kind - Resolved kind.
 * @returns {*} The constrained value (unchanged for non-strings).
 */
function applyLengthConstraints(value, att, kind) {
  if (typeof value !== 'string' || !STRING_DEMO_KINDS.has(kind)) return value;
  const lm = att && att.length_max != null ? att.length_max : null;
  const ln = att && att.length_min != null ? att.length_min : null;
  if (lm != null && value.length > lm) value = value.slice(0, lm);
  if (ln != null && value.length < ln) value = value.padEnd(ln, 'x');
  return value;
}

/**
 * Generates a numeric value using an explicit distribution override, coercing to
 * the target numeric kind (int rounds, float/number keep precision).
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_GENERATORS).
 * @param {Object} att - Attribute definition (for min/max/decimal hints).
 * @param {string} kind - Numeric kind.
 * @param {Object} [params] - Distribution-specific parameter overrides (mean, stddev, etc.).
 * @returns {*} Generated value in the kind's expected format.
 */
function generateNumberWithDistribution(distribution, att, kind, params) {
  return generateNumberWithDistributions(
    [{ type: distribution, params: params || {}, weight: 1 }],
    att,
    kind
  );
}

/**
 * Generates a numeric value using an explicit array of weighted distribution
 * overrides, coercing to the target numeric kind (int rounds, float/number keep
 * precision). Each entry is `{type, params, weight}`; weighted selection happens
 * inside `generateNumberFromDistributions`.
 * @param {Array<{type:string, params?:Object, weight?:number}>} distributions
 * @param {Object} att - Attribute definition (for min/max/decimal hints).
 * @param {string} kind - Numeric kind.
 * @returns {*} Generated value in the kind's expected format.
 */
function generateNumberWithDistributions(distributions, att, kind) {
  const overrideAtt = Object.assign({}, att, {
    demo_data_distributions: distributions
  });
  const res = generateNumberFromDistributions(overrideAtt);
  const numeric = (res && typeof res === 'object' && 'value' in res) ? res.value : res;
  if (kind === 'number') return res;
  if (kind === 'int') return Math.round(numeric);
  if (kind === 'range') return Math.round(numeric * 10) / 10;
  const decimals = (att.number && att.number.decimal_units != null) ? att.number.decimal_units : 3;
  return parseFloat(Number(numeric).toFixed(decimals));
}

/**
 * Returns the names of the named demo value generators available for string-like
 * columns (e.g. person_name, company_name). Used by the per-column UI selector.
 * @returns {string[]}
 */
export function getDemoGeneratorNames() {
  return Object.keys(DEMO_CUSTOM_FN_REGISTRY);
}

/**
 * Returns the names of the available statistical distributions. Used by the
 * per-column UI selector for numeric columns.
 * @returns {string[]}
 */
export function getDistributionNames() {
  return Object.keys(DISTRIBUTION_GENERATORS);
}

/**
 * Returns the parameter metadata for a given distribution, so the demo dialog can
 * reveal the relevant inputs (with defaults and validation bounds) when that
 * distribution is selected. Returns a deep-ish copy so callers can mutate freely.
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_PARAMS).
 * @returns {Array<{key:string, default:(number|number[]), min?:number, max?:number, integer?:boolean, array?:boolean}>}
 *   Ordered parameter specs, or an empty array if the distribution is unknown.
 */
export function getDistributionParams(distribution) {
  const specs = DISTRIBUTION_PARAMS[distribution];
  if (!specs) return [];
  return specs.map(s => Object.assign({}, s, {
    default: Array.isArray(s.default) ? s.default.slice() : s.default
  }));
}

/**
 * Analyzes all columns in a relation and classifies them as "generate" or "skip"
 * for demo data purposes. Used by the UI to show which columns will receive
 * generated data (and what control to offer) and which will be skipped (with reasons).
 *
 * Skip reasons: 'flag' (att.demo_data_skip is true), 'derived' (computed column),
 * 'reference' (association/pointer/lookup — left empty unless resolvable),
 * 'type' (kind has no generator).
 *
 * Each generate entry also carries `numeric`/`stringish`/`bundle` flags and the
 * current `customFn` so the UI can render the appropriate per-column control.
 *
 * @param {Object} st - The relation state object with `relation.columns`.
 * @returns {{generate: Array<{name:string, kind:string, customFn:string|null, numeric:boolean, stringish:boolean, bundle:boolean}>,
 *            skip: Array<{name:string, kind:string, reason:string}>}}
 *   Classification of columns into generatable and skippable sets.
 */
export function getColumnGenerationInfo(st) {
  const resolveColumnKind = _deps.resolveColumnKind;
  const isAttObject = _deps.isAttObject;
  const getAtt = _deps.getAtt;

  if (!st || !st.relation || !st.relation.columns) return { generate: [], skip: [] };

  const colNames = Object.keys(st.relation.columns);
  const generate = [];
  const skip = [];

  for (let i = 0; i < colNames.length; i++) {
    const colName = colNames[i];
    const colDef = st.relation.columns[colName];
    const kind = resolveColumnKind(colDef);
    const att = (getAtt ? getAtt(st, i) : null) || {};

    if (att.demo_data_skip) {
      skip.push({ name: colName, kind, reason: 'flag' });
      continue;
    }

    if (kind === 'derived' || isDerivedAttDef(att)) {
      skip.push({ name: colName, kind, reason: 'derived' });
      continue;
    }

    if (isBundleAttDef(kind, att)) {
      generate.push({ name: colName, kind, customFn: null, numeric: false, stringish: false, bundle: true });
      continue;
    }

    if (REFERENCE_DEMO_KINDS.has(kind) || kind === 'relation' || kind === 'file' || kind === 'group') {
      // Pointer/association columns are generated when their target entities have
      // loaded records; otherwise (and always for lookups) they are skipped.
      const refKind = resolveReferenceKind(kind, att);
      if (refKind && referenceHasResolvableTargets(refKind, att)) {
        generate.push({ name: colName, kind, customFn: null, numeric: false, stringish: false, bundle: false, reference: true });
        continue;
      }
      skip.push({ name: colName, kind, reason: (refKind || REFERENCE_DEMO_KINDS.has(kind)) ? 'reference' : 'type' });
      continue;
    }

    const numCfg = att.number || {};
    generate.push({
      name: colName,
      kind,
      colIndex: i,
      customFn: att.demo_data_fn || null,
      numeric: NUMERIC_DEMO_KINDS.has(kind),
      stringish: STRING_DEMO_KINDS.has(kind),
      numberMin: numCfg.min != null ? numCfg.min : null,
      numberMax: numCfg.max != null ? numCfg.max : null,
      existingDistributions: Array.isArray(att.demo_data_distributions) ? att.demo_data_distributions : null
    });
  }

  return { generate, skip };
}

/**
 * Generates `count` rows of demo data for an existing entity/relation.
 * Respects per-column skip flags, SKIP_KINDS, audit attributes, custom generator
 * functions (`demo_data_fn`), select/radio option pools, and distribution configs.
 *
 * ID uniqueness: Scans existing items to find the max ID and starts the counter
 * from max+1, ensuring no ID collisions with pre-existing rows.
 *
 * Special handling:
 * - Audit atts (created_by, etc.) get realistic user/date values.
 * - Select/radio use `getColumnOptions` from `_deps` to pick from actual option keys.
 * - Custom functions from `DEMO_CUSTOM_FN_REGISTRY` are invoked when `demo_data_fn` matches.
 *
 * Per-column configuration (`columnConfig`) lets the caller override generation
 * for individual columns: `{ [colName]: { skip?:boolean, fn?:string, distribution?:string, params?:Object } }`.
 * - `skip`: leave the column empty.
 * - `fn`: use a named generator from DEMO_CUSTOM_FN_REGISTRY (string-like columns).
 * - `distribution`: drive a numeric column from the named statistical distribution.
 * - `params`: distribution-specific parameter overrides (e.g. {mean, stddev}); see DISTRIBUTION_PARAMS.
 *
 * @param {Object} st - The relation state object with `relation.columns` and `relation.items`.
 * @param {number} count - Number of rows to generate.
 * @param {Object<string, {skip?:boolean, fn?:string, distribution?:string, params?:Object}>} [columnConfig] - Optional per-column overrides.
 * @returns {Array<Array>} Array of generated rows (each row is an array of cell values).
 */
export function generateDemoDataForEntity(st, count, columnConfig) {
  const resolveColumnKind = _deps.resolveColumnKind;
  const isAttObject = _deps.isAttObject;
  const getAtt = _deps.getAtt;
  const isAuditAtt = _deps.isAuditAtt;
  const getAuditKind = _deps.getAuditKind;
  const cfgMap = columnConfig || {};

  if (!st || !st.relation || !st.relation.columns) return [];

  const colNames = Object.keys(st.relation.columns);
  const colDefs = Object.values(st.relation.columns);
  const rows = [];
  const idCounter = { value: 1 };

  const myEntityName = st.relation.name || null;
  const myIdIdx = getEntityIdColumnIndex(st.relation);

  const existingItems = st.relation.items || [];
  for (const row of existingItems) {
    if (myIdIdx !== -1) {
      const id = parseInt(row[myIdIdx]);
      if (!isNaN(id) && id >= idCounter.value) idCounter.value = id + 1;
    }
  }

  for (let r = 0; r < count; r++) {
    const row = new Array(colNames.length).fill(null);

    for (let i = 0; i < colNames.length; i++) {
      const colName = colNames[i];
      const colDef = colDefs[i];
      const kind = resolveColumnKind(colDef);
      const att = (getAtt ? getAtt(st, i) : null) || {};
      const cfg = cfgMap[colName] || {};

      if (att.demo_data_skip || cfg.skip) {
        row[i] = null;
        continue;
      }

      // Derived/computed columns are never generated — left empty to be recomputed.
      if (kind === 'derived' || isDerivedAttDef(att)) {
        row[i] = null;
        continue;
      }

      // Bundle (structured) columns get an object value built from their members.
      // Association members inside the bundle mirror their reciprocal link back
      // into the target record, so pass the owning row identity down.
      if (isBundleAttDef(kind, att)) {
        const myRowId = (myIdIdx >= 0 && row[myIdIdx] != null) ? String(row[myIdIdx]) : null;
        row[i] = generateBundleValue(getBundleMembersDef(att), idCounter, myEntityName, myRowId);
        continue;
      }

      // Pointer/association kinds: link to real loaded records when resolvable,
      // otherwise leave explicitly empty. Lookups stay computed (left empty).
      // Associations also mirror the reciprocal link into the target record so
      // generated demo data is bidirectionally consistent.
      const refKind = resolveReferenceKind(kind, att);
      if (refKind) {
        const myRowId = (myIdIdx >= 0 && row[myIdIdx] != null) ? String(row[myIdIdx]) : null;
        row[i] = generateReferenceCellValue(refKind, att, myEntityName, myRowId, colName);
        continue;
      }

      // Remaining reference/special kinds (lookup/relation/file/group) are left
      // explicitly empty — valid values aren't synthesized here.
      if (SKIP_KINDS.has(kind)) {
        row[i] = null;
        continue;
      }

      if (isAuditAtt && isAuditAtt(colDef)) {
        const auditKind = getAuditKind(colDef);
        if (auditKind === 'created_by' || auditKind === 'last_modified_by') {
          const users = ['DuarteGouveia', 'Admin', 'JohnDoe', 'MariaSilva'];
          row[i] = users[Math.floor(Math.random() * users.length)];
        } else if (auditKind === 'created_when' || auditKind === 'last_modified_when') {
          const d = new Date(Date.now() - Math.floor(Math.random() * 90 * 24 * 60 * 60 * 1000));
          row[i] = d.toISOString().slice(0, 19).replace('T', ' ');
        }
        continue;
      }

      // Per-column named-generator override (or attribute default).
      const fnName = cfg.fn || att.demo_data_fn;
      if (fnName) {
        const customFn = DEMO_CUSTOM_FN_REGISTRY[fnName];
        if (customFn) {
          row[i] = applyLengthConstraints(customFn(att, i, row, st), att, kind);
          continue;
        }
      }

      // Per-column distribution override(s) for numeric columns.
      if (NUMERIC_DEMO_KINDS.has(kind) && (cfg.distributions || cfg.distribution)) {
        let dists = null;
        if (Array.isArray(cfg.distributions) && cfg.distributions.length > 0) {
          dists = cfg.distributions.filter(d => d && DISTRIBUTION_GENERATORS[d.type]);
        } else if (cfg.distribution && DISTRIBUTION_GENERATORS[cfg.distribution]) {
          dists = [{ type: cfg.distribution, params: cfg.params || {}, weight: 1 }];
        }
        if (dists && dists.length > 0) {
          row[i] = generateNumberWithDistributions(dists, att, kind);
          continue;
        }
      }

      if (kind === 'select' || kind === 'radio') {
        const opts = _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {};
        const keys = Object.keys(opts);
        if (keys.length > 0) {
          row[i] = keys[Math.floor(Math.random() * keys.length)];
        }
        continue;
      }

      const gen = DEMO_GENERATORS[kind];
      if (gen) {
        row[i] = applyLengthConstraints(gen(att, i, row, st, idCounter), att, kind);
      }
    }

    rows.push(row);
  }

  return rows;
}

/**
 * Generates a complete demo relation with a rich, diverse schema and 50 pre-populated rows.
 * This is the main "showcase" function used to demonstrate the system's capabilities.
 *
 * The generated relation includes columns of many kinds: id, guid, ulid, fid, text,
 * select, boolean, number, date, time, textarea, password, email, tel, url, search,
 * color, radio, file, range, pointer, relation (nested), multi-value variants,
 * and audit columns (created_by, created_when, last_modified_by, last_modified_when).
 *
 * Also includes a multi-calendar date column with 7 calendar systems configured.
 *
 * Depends heavily on `_deps` — destructures resolveColumnKind, isAttObject, isMultiType,
 * getMultiBaseType, isAuditAtt, getAuditKind, createEmptyFileRelation, generateGuid,
 * generateUlid, gregorianToJDN. Missing deps will cause runtime errors.
 *
 * @returns {Object} A complete relation object with pot, guid, name, columns, options,
 *   rel_options, and items (50 rows).
 */
export function generateDemoRelation() {
  const resolveColumnKind = _deps.resolveColumnKind;
  const isAttObject = _deps.isAttObject;
  const isMultiType = _deps.isMultiType;
  const getMultiBaseType = _deps.getMultiBaseType;
  const isAuditAtt = _deps.isAuditAtt;
  const getAuditKind = _deps.getAuditKind;
  const createEmptyFileRelation = _deps.createEmptyFileRelation;
  const generateGuid = _deps.generateGuid;
  const generateUlid = _deps.generateUlid;
  const gregorianToJDN = _deps.gregorianToJDN;

  const ordersSchema = {
    columns: {
      id: 'id',
      product: 'string',
      quantity: 'int',
      price: 'float'
    }
  };
  
  const tagsSchema = {
    columns: {
      id: 'id',
      tag_name: 'string',
      priority: 'int'
    }
  };
  
  const columns = {
    id: 'id',
    guid_col: {
      attribute_kind: ['guid'],
      name: { pt: 'GUID', en: 'GUID', es: 'GUID', fr: 'GUID', it: 'GUID', de: 'GUID' }
    },
    ulid_col: {
      attribute_kind: ['ulid'],
      name: { pt: 'ULID', en: 'ULID', es: 'ULID', fr: 'ULID', it: 'ULID', de: 'ULID' }
    },
    fid_col: {
      attribute_kind: ['fid'],
      name: { pt: 'Identificador Amigável', en: 'Friendly ID', es: 'ID Amigable', fr: 'ID Convivial', it: 'ID Amichevole', de: 'Freundliche ID' },
      fid: {
        segments: [
          { type: 'literal', value: 'X' },
          { type: 'sequence', padding: 3 }
        ],
        scope: 'relation'
      }
    },
    name: {
      attribute_kind: ['text'],
      name: {"pt":"Nome Completo","en":"Full Name"},
      short_name: 'Nome',
      mandatory: true,
      interface_width: 'long',
      description: {"pt":"Nome completo do utilizador","en":"Full user name"},
      length_min: 2,
      length_max: 100
    },
    country: 'select',
    active: 'boolean',
    score: {
      attribute_kind: ['number'],
      name: 'Pontuação',
      short_name: 'Pts',
      suffix: 'pontos',
      interface_width: 'short',
      recomended: true,
      description: 'Pontuação acumulada',
      number: {
        group: 'N0',
        min: 0,
        max: 10000,
        show_thousands_separator: true,
        decimal_units: 0
      }
    },
    birth_date: 'date',
    created_at: {
      attribute_kind: ['date'],
      name: 'Data de Criação',
      short_name: 'Criado',
      readonly: true,
      visible_in_edit: false,
      visible_in_new: false
    },
    start_time: 'time',
    notes: {
      attribute_kind: ['textarea'],
      name: 'Notas',
      interface_width: 'long',
      show_description: true,
      description: 'Observações e notas adicionais'
    },
    password: {
      attribute_kind: ['password'],
      name: 'Palavra-passe',
      mandatory: true,
      visible_in_view: false,
      visible_in_delete: false,
      length_min: 8
    },
    email: {
      attribute_kind: ['text'],
      name: 'Email',
      short_name: 'Email',
      mandatory: true,
      autocomplete: true,
      label_prefix: '📧 '
    },
    phone: 'tel',
    website: 'url',
    search_terms: 'search',
    fav_color: 'color',
    priority_level: 'radio',
    attachments: 'file',
    priority: {
      attribute_kind: ['range'],
      name: 'Priority',
      short_name: 'Prio',
      range: { min: 0, max: 10 }
    },
    ref_company_type: {
      attribute_kind: ['pointer'],
      name: {"pt":"Tipo de Empresa","en":"Company Type Ref"},
      short_name: 'Tipo',
      pointer: {
        targets: [
          { target_entity: 'company_type', target_display_atts: [] }
        ],
        cardinality_min: 0,
        cardinality_max: 1
      }
    },
    multi_names: 'multi_string',
    multi_scores: 'multi_int',
    multi_measures: 'multi_float',
    multi_flags: 'multi_boolean',
    multi_dates: 'multi_date',
    multi_emails: 'multi_email',
    multi_colors: 'multi_color',
    multi_notes: {
      attribute_kind: ['textarea'],
      name: 'Notas Múltiplas',
      short_name: 'MNotas',
      multiple: true,
      interface_width: 'long'
    },
    multi_score_att: {
      attribute_kind: ['number'],
      name: 'Pontuações',
      short_name: 'MPts',
      multiple: true,
      suffix: 'pts',
      number: {
        group: 'R',
        decimal_units: 2,
        show_spin_buttons: true,
        step: 0.5
      }
    },
    full_date: {
      attribute_kind: ['date'],
      kind: 'datetime',
      name: { pt: 'Data Completa', en: 'Full Date', es: 'Fecha Completa', fr: 'Date Complète', it: 'Data Completa', de: 'Volles Datum' },
      short_name: { pt: 'DtCompl', en: 'FullDt' },
      date: {
        calendar_s: [
          {
            calendar: 'gregorian',
            title: { pt: 'Gregoriano', en: 'Gregorian', es: 'Gregoriano', fr: 'Grégorien', it: 'Gregoriano', de: 'Gregorianisch' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'gregorian_swatchbeats',
            title: { pt: 'Gregoriano (Swatch Beats)', en: 'Gregorian (Swatch Beats)', es: 'Gregoriano (Swatch Beats)', fr: 'Grégorien (Swatch Beats)', it: 'Gregoriano (Swatch Beats)', de: 'Gregorianisch (Swatch Beats)' },
            active: true,
            min_unit: 'year',
            max_unit: 'centibeat'
          },
          {
            calendar: 'chinese',
            title: { pt: 'Chinês', en: 'Chinese', es: 'Chino', fr: 'Chinois', it: 'Cinese', de: 'Chinesisch' },
            active: true,
            min_unit: 'cycle',
            max_unit: 'second'
          },
          {
            calendar: 'japanese',
            title: { pt: 'Japonês', en: 'Japanese', es: 'Japonés', fr: 'Japonais', it: 'Giapponese', de: 'Japanisch' },
            active: true,
            min_unit: 'era',
            max_unit: 'second'
          },
          {
            calendar: 'hijri',
            title: { pt: 'Hijri (Islâmico)', en: 'Hijri (Islamic)', es: 'Hijri (Islámico)', fr: 'Hijri (Islamique)', it: 'Hijri (Islamico)', de: 'Hijri (Islamisch)' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'rumi',
            title: { pt: 'Rumi (Otomano)', en: 'Rumi (Ottoman)', es: 'Rumi (Otomano)', fr: 'Roumi (Ottoman)', it: 'Rumi (Ottomano)', de: 'Rumi (Osmanisch)' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'french_republican',
            title: { pt: 'Republicano Francês', en: 'French Republican', es: 'Republicano Francés', fr: 'Républicain Français', it: 'Repubblicano Francese', de: 'Französisch Republikanisch' },
            active: true,
            min_unit: 'year',
            max_unit: 'decimal_second'
          }
        ]
      }
    },
    orders: 'relation',
    tags: 'relation',
    audit_created_by: {
      attribute_kind: ['created_by'],
      name: { pt: 'Criado por', en: 'Created by', es: 'Creado por', fr: 'Créé par', it: 'Creato da', de: 'Erstellt von' }
    },
    audit_created_when: {
      attribute_kind: ['created_when'],
      name: { pt: 'Data de criação', en: 'Creation date', es: 'Fecha de creación', fr: 'Date de création', it: 'Data di creazione', de: 'Erstellungsdatum' }
    },
    audit_modified_by: {
      attribute_kind: ['last_modified_by'],
      name: { pt: 'Modificado por', en: 'Modified by', es: 'Modificado por', fr: 'Modifié par', it: 'Modificato da', de: 'Geändert von' }
    },
    audit_modified_when: {
      attribute_kind: ['last_modified_when'],
      name: { pt: 'Data de modificação', en: 'Modification date', es: 'Fecha de modificación', fr: 'Date de modification', it: 'Data di modifica', de: 'Änderungsdatum' }
    }
  };
  
  const ordersIdCounter = { value: 1 };
  const tagsIdCounter = { value: 1 };
  
  const options = {
    country: {
      pt: '🇵🇹 Portugal',
      es: '🇪🇸 España',
      fr: '🇫🇷 France',
      de: '🇩🇪 Deutschland',
      it: '🇮🇹 Italia',
      uk: '🇬🇧 United Kingdom',
      us: '🇺🇸 United States',
      br: '🇧🇷 Brasil',
      jp: '🇯🇵 Japan',
      cn: '🇨🇳 China'
    },
    priority_level: {
      low: '🟢 Baixa',
      medium: '🟡 Média',
      high: '🟠 Alta',
      critical: '🔴 Crítica'
    },
    'relation.single_item_mode': [ 'dialog', 'right', 'bottom' ]
  };
  
  const rel_options = {
    editable: false,
    show_stats: true,
    show_multicheck: true,
    show_natural_order: true,
    show_id: true,
    show_column_kind: true,
    show_hierarchy: true,
    hierarchy_column: 'parent',
    single_item_mode: 'dialog',
    label_field_top_down: true,
    OnDoubleClickAction: 'view',
    general_view_options: ['Table', 'Cards', 'Agenda', 'Pivot', 'Analysis', 'AI', 'Saved', 'Structure'],
    general_always_visible_options: ['New', 'New Fast', 'Advanced Search', 'Remove Duplicates', 'Paper Form', 'Select One', 'Select Many', 'Choose Many', 'Import from File', 'Export to file', 'Integrity Check', 'Output State', 'Output State Full', 'Relation JSON'],
    general_line_options: ['View', 'Edit', 'Copy', 'New', 'New Fast', 'Delete', 'Paper Form'],
    general_multi_options: ['Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked', 'Multi View', 'Multi Edit', 'Multi Copy', 'Multi Delete', 'Group Edit', 'Merge']
  };
  
  const countryKeys = Object.keys(options.country);
  
  const columnKeys = Object.keys(columns);
  const columnTypes = Object.values(columns);
  const items = [];
  
  for (let i = 0; i < 50; i++) {
    const row = columnTypes.map((type, idx) => {
      const colName = columnKeys[idx];
      if (colName === 'id') return String(i + 1);
      if (colName === 'guid_col') return generateGuid();
      if (colName === 'ulid_col') return generateUlid();
      if (colName === 'fid_col') return 'X' + String(i + 1).padStart(3, '0');
      
      if (isAttObject(type) && isAuditAtt(type)) {
        const kind = getAuditKind(type);
        if (kind === 'created_by' || kind === 'last_modified_by') {
          const users = ['DuarteGouveia', 'Admin', 'JohnDoe', 'MariaSilva'];
          return users[Math.floor(Math.random() * users.length)];
        }
        if (kind === 'created_when' || kind === 'last_modified_when') {
          const d = new Date(Date.now() - Math.floor(Math.random() * 90 * 24 * 60 * 60 * 1000));
          return d.toISOString().slice(0, 19).replace('T', ' ');
        }
        return null;
      }
      
      if (Math.random() < 0.05) return null; // 5% nulls
      
      const resolvedType = resolveColumnKind(type);
      
      if (resolvedType === 'relation') {
        if (colName === 'orders') {
          return generateNestedRelation(ordersSchema, ordersIdCounter);
        } else if (colName === 'tags') {
          return generateNestedRelation(tagsSchema, tagsIdCounter);
        }
      }
      
      if (resolvedType === 'select' && colName === 'country') {
        return countryKeys[Math.floor(Math.random() * countryKeys.length)];
      }
      
      if (resolvedType === 'radio' && options[colName]) {
        const keys = Object.keys(options[colName]);
        return keys[Math.floor(Math.random() * keys.length)];
      }
      
      if (resolvedType === 'file') {
        return createEmptyFileRelation();
      }
      
      if (resolvedType === 'range' && colName === 'priority') {
        return Math.round(Math.random() * 10 * 10) / 10;
      }
      
      if (isAttObject(type) && Array.isArray(type.attribute_kind) && type.attribute_kind.includes('date') && type.date && Array.isArray(type.date.calendar_s)) {
        const d = new Date(Date.now() - Math.floor(Math.random() * 365 * 2 * 24 * 60 * 60 * 1000));
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        const hour = d.getHours();
        const minute = d.getMinutes();
        const second = d.getSeconds();
        const jdn = gregorianToJDN(year, month, day);
        const timeFrac = (hour + minute / 60 + second / 3600) / 24;
        return {
          numeric: jdn + timeFrac,
          calendar: 'gregorian',
          components: { year, month, day, hour, minute, second }
        };
      }
      
      if (resolvedType === 'pointer' && colName === 'ref_company_type') {
        const targetId = String(Math.floor(Math.random() * 3) + 1);
        return {
          pot: 'relation',
          guid: '',
          name: '',
          columns: { id: 'id', entity: 'string', foreign_key: 'string' },
          rel_options: { editable: false },
          items: [['1', 'company_type', targetId]]
        };
      }

      if (isMultiType(resolvedType)) {
        const baseType = getMultiBaseType(resolvedType);
        const count = Math.floor(Math.random() * 4) + 1;
        return Array.from({ length: count }, () => generateRandomValue(baseType));
      }

      const attDef = isAttObject(type) ? type : null;
      if (attDef && attDef.multiple) {
        const baseKind = resolveColumnKind(type);
        const count = Math.floor(Math.random() * 4) + 1;
        return Array.from({ length: count }, () => generateRandomValue(baseKind));
      }
      
      return generateRandomValue(resolvedType);
    });
    items.push(row);
  }
  
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: columns,
    options: options,
    rel_options: rel_options,
    items: items
  };
}
