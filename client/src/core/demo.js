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
 * Minimum share of generated values that must be clamped before the advisory
 * range warning fires. Below this the tail poking past a column bound is too
 * small to be worth flagging (e.g. a fraction of a percent of a normal's tail).
 * @const {number}
 */
const CLAMP_WARNING_THRESHOLD = 0.05;

/**
 * Minimum share on a single side (below colMin / above colMax) for that side to
 * be reported. Keeps a negligible opposite tail from turning an "above" warning
 * into a "both" warning.
 * @const {number}
 */
const CLAMP_SIDE_EPSILON = 0.01;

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

/** Clamps a probability to the closed unit interval [0, 1]. */
function clamp01(x) {
  if (!isFinite(x)) return 0;
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

/**
 * Abramowitz & Stegun 7.1.26 approximation of the error function.
 * Accurate to ~1.5e-7 over the whole real line — plenty for an advisory percentage.
 * @param {number} x
 * @returns {number} erf(x)
 */
function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

/**
 * Cumulative distribution function of the normal distribution N(mean, sd²).
 * @param {number} x
 * @param {number} mean
 * @param {number} sd - Standard deviation; degenerates to a step at the mean when ≤ 0.
 * @returns {number} P(X ≤ x)
 */
function normalCdf(x, mean, sd) {
  if (!(sd > 0)) return x < mean ? 0 : 1;
  return 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
}

/**
 * Natural log of the Gamma function (Lanczos approximation). Used by the
 * regularized incomplete gamma/beta routines below.
 * @param {number} z
 * @returns {number} ln Γ(z)
 */
function lnGamma(z) {
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  }
  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * Regularized lower incomplete gamma function P(s, x) = γ(s, x) / Γ(s).
 * Equals the CDF of a Gamma(shape=s, scale=1) distribution. Uses the series
 * expansion for x < s+1 and the Lentz continued fraction (for Q = 1 − P)
 * otherwise. Backs the gamma, chi-squared and Poisson CDFs.
 * @param {number} s - Shape (> 0).
 * @param {number} x - Argument (≥ 0).
 * @returns {number} P(s, x) in [0, 1].
 */
function regularizedGammaP(s, x) {
  if (x <= 0) return 0;
  if (s <= 0) return 1;
  const gln = lnGamma(s);
  if (x < s + 1) {
    let ap = s;
    let del = 1 / s;
    let sum = del;
    for (let n = 0; n < 300; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-14) break;
    }
    return clamp01(sum * Math.exp(-x + s * Math.log(x) - gln));
  }
  const FPMIN = 1e-300;
  let b = x + 1 - s;
  let c = 1 / FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 300; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  const q = Math.exp(-x + s * Math.log(x) - gln) * h;
  return clamp01(1 - q);
}

/**
 * Lentz continued fraction for the regularized incomplete beta function.
 * @param {number} x
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function betaContinuedFraction(x, a, b) {
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  return h;
}

/**
 * Regularized incomplete beta function I_x(a, b) = CDF of a Beta(a, b)
 * distribution at x. Backs the beta, Student-t and binomial CDFs.
 * @param {number} x - Argument in [0, 1].
 * @param {number} a
 * @param {number} b
 * @returns {number} I_x(a, b) in [0, 1].
 */
function regularizedBetaI(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(
    lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return clamp01(front * betaContinuedFraction(x, a, b) / a);
  }
  return clamp01(1 - front * betaContinuedFraction(1 - x, b, a) / b);
}

/**
 * Cumulative distribution functions for each statistical distribution, evaluated
 * at a column bound to estimate the exact share of generated values that would be
 * clamped to it. Each entry's `cdf(x, params, colMin, colMax)` returns P(X ≤ x).
 *
 * `discrete: true` marks integer-valued distributions, for which the share below
 * the column minimum is P(X < colMin) = P(X ≤ ⌈colMin⌉ − 1) rather than
 * P(X ≤ colMin); the share above is always P(X > colMax) = 1 − cdf(colMax).
 *
 * Only `polynomial` is omitted: its generator normalises output to span the
 * column bounds, so it never clamps. `uniform` falls back to the column bounds
 * for absent params, mirroring its generator.
 *
 * @const {Object.<string, {discrete?:boolean, cdf: function(number, Object, (number|null)=, (number|null)=): number}>}
 */
const DISTRIBUTION_CDFS = {
  uniform: {
    exact: true,
    cdf(x, p, colMin, colMax) {
      const lo = (p.min != null && isFinite(p.min)) ? p.min
        : (colMin != null && isFinite(colMin) ? colMin : 0);
      const hi = (p.max != null && isFinite(p.max)) ? p.max
        : (colMax != null && isFinite(colMax) ? colMax : 100);
      if (hi <= lo) return x < lo ? 0 : 1;
      if (x <= lo) return 0;
      if (x >= hi) return 1;
      return (x - lo) / (hi - lo);
    }
  },
  triangular: {
    exact: true,
    cdf(x, p) {
      const a = finiteNum(p.min, 0);
      const b = finiteNum(p.max, 1);
      if (b <= a) return x < a ? 0 : 1;
      let c = finiteNum(p.mode, (a + b) / 2);
      if (c < a) c = a;
      if (c > b) c = b;
      if (x <= a) return 0;
      if (x >= b) return 1;
      if (x <= c) {
        const denom = (b - a) * (c - a);
        return denom > 0 ? ((x - a) * (x - a)) / denom : (x >= c ? 1 : 0);
      }
      const denom = (b - a) * (b - c);
      return denom > 0 ? 1 - ((b - x) * (b - x)) / denom : 1;
    }
  },
  normal: {
    cdf(x, p) {
      return normalCdf(x, finiteNum(p.mean, 0), Math.abs(finiteNum(p.stddev, 1)));
    }
  },
  lognormal: {
    cdf(x, p) {
      if (x <= 0) return 0;
      const mu = finiteNum(p.mu, 0);
      const sigma = Math.abs(finiteNum(p.sigma, 1)) || 1e-9;
      return normalCdf(Math.log(x), mu, sigma);
    }
  },
  exponential: {
    cdf(x, p) {
      const lambda = Math.max(finiteNum(p.lambda, 1), 1e-9);
      return x <= 0 ? 0 : clamp01(1 - Math.exp(-lambda * x));
    }
  },
  gamma: {
    cdf(x, p) {
      const shape = Math.max(finiteNum(p.shape, 2), 1e-9);
      const scale = finiteNum(p.scale, 1);
      if (scale <= 0) return x < 0 ? 0 : 1;
      return x <= 0 ? 0 : regularizedGammaP(shape, x / scale);
    }
  },
  weibull: {
    cdf(x, p) {
      const shape = Math.max(finiteNum(p.shape, 1), 1e-9);
      const scale = Math.max(finiteNum(p.scale, 1), 1e-9);
      return x <= 0 ? 0 : clamp01(1 - Math.exp(-Math.pow(x / scale, shape)));
    }
  },
  pareto: {
    cdf(x, p) {
      const alpha = Math.max(finiteNum(p.alpha, 1), 1e-9);
      const xmin = Math.max(finiteNum(p.xmin, 1), 1e-9);
      return x < xmin ? 0 : clamp01(1 - Math.pow(xmin / x, alpha));
    }
  },
  cauchy: {
    cdf(x, p) {
      const loc = finiteNum(p.location, 0);
      const scale = Math.max(finiteNum(p.scale, 1), 1e-9);
      return clamp01(0.5 + Math.atan((x - loc) / scale) / Math.PI);
    }
  },
  chi_squared: {
    cdf(x, p) {
      const k = Math.max(finiteNum(p.k, 2), 1e-9);
      return x <= 0 ? 0 : regularizedGammaP(k / 2, x / 2);
    }
  },
  student_t: {
    cdf(x, p) {
      const nu = Math.max(finiteNum(p.nu, 5), 1e-9);
      const ib = regularizedBetaI(nu / (nu + x * x), nu / 2, 0.5);
      return x > 0 ? clamp01(1 - 0.5 * ib) : clamp01(0.5 * ib);
    }
  },
  beta: {
    cdf(x, p) {
      const a = Math.max(finiteNum(p.alpha, 2), 1e-9);
      const b = Math.max(finiteNum(p.beta, 5), 1e-9);
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return regularizedBetaI(x, a, b);
    }
  },
  poisson: {
    discrete: true,
    cdf(x, p) {
      const lambda = Math.max(finiteNum(p.lambda, 1), 0);
      const k = Math.floor(x);
      if (k < 0) return 0;
      // P(X ≤ k) = Q(k+1, λ) = 1 − P(k+1, λ)
      return clamp01(1 - regularizedGammaP(k + 1, lambda));
    }
  },
  binomial: {
    discrete: true,
    cdf(x, p) {
      const n = Math.max(Math.round(finiteNum(p.n, 10)), 0);
      const prob = Math.min(Math.max(finiteNum(p.p, 0.5), 0), 1);
      const k = Math.floor(x);
      if (k < 0) return 0;
      if (k >= n) return 1;
      // P(X ≤ k) = I_{1−p}(n−k, k+1)
      return regularizedBetaI(1 - prob, n - k, k + 1);
    }
  },
  zipf: {
    discrete: true,
    cdf(x, p) {
      const s = Math.max(finiteNum(p.s, 1), 0);
      const N = Math.max(Math.round(finiteNum(p.N, 100)), 1);
      const k = Math.floor(x);
      if (k < 1) return 0;
      if (k >= N) return 1;
      let num = 0;
      let den = 0;
      for (let i = 1; i <= N; i++) {
        const term = 1 / Math.pow(i, s);
        den += term;
        if (i <= k) num += term;
      }
      return den > 0 ? clamp01(num / den) : 1;
    }
  }
};

/**
 * Estimates the share of generated values that would be clamped below the column
 * minimum and above the column maximum, using each distribution's closed-form CDF.
 *
 * `generateNumberFromDistributions` clamps any draw with `value < colMin` up to
 * `colMin` and any draw with `value > colMax` down to `colMax`, so:
 * - below = P(X < colMin)  — for continuous dists this is `cdf(colMin)`; for
 *   integer-valued dists it is `cdf(⌈colMin⌉ − 1)`.
 * - above = P(X > colMax) = 1 − cdf(colMax).
 *
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_CDFS).
 * @param {Object} params - Entered distribution parameters.
 * @param {number|null} colMin - Column minimum, or null when unbounded below.
 * @param {number|null} colMax - Column maximum, or null when unbounded above.
 * @returns {{below:number, above:number}|null} Fractions in [0, 1], or null when
 *   the distribution has no CDF (e.g. `polynomial`).
 */
function estimateClampFractions(distribution, params, colMin, colMax) {
  const entry = DISTRIBUTION_CDFS[distribution];
  if (!entry) return null;
  const cdf = (x) => entry.cdf(x, params, colMin, colMax);
  let below = 0;
  let above = 0;
  if (colMin != null && isFinite(colMin)) {
    below = entry.discrete ? cdf(Math.ceil(colMin) - 1) : cdf(colMin);
  }
  if (colMax != null && isFinite(colMax)) {
    above = 1 - cdf(colMax);
  }
  return { below: clamp01(below), above: clamp01(above) };
}

/**
 * Estimates how much generated data a distribution's parameters would lose to the
 * column's configured min/max clamping, and returns an advisory descriptor when
 * that share is large enough to be worth flagging.
 *
 * `generateNumberFromDistributions` clamps every draw to `[colMin, colMax]` (see
 * the clamping at the end of that function); when a distribution puts a meaningful
 * share of its mass past a bound, those draws all pile up on the boundary. This
 * helper computes that share from each distribution's closed-form CDF and only
 * fires above `CLAMP_WARNING_THRESHOLD`, so a negligible tail no longer warns and
 * the warning can report the approximate affected percentage.
 *
 * Every distribution with a closed-form CDF is covered (including the heavy-tailed
 * `cauchy` and `pareto`, where the actual clamped share is now computed precisely).
 * Only `polynomial` produces no warning — its generator rescales output to span
 * the column bounds, so it never clamps.
 *
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_CDFS).
 * @param {Object} params - Entered parameters (e.g. `{min, max}` or `{mean, stddev}`).
 * @param {number|null|undefined} colMin - Column's `att.number.min`.
 * @param {number|null|undefined} colMax - Column's `att.number.max`.
 * @returns {{belowMin:boolean, aboveMax:boolean, colMin:(number|null), colMax:(number|null), belowFraction:number, aboveFraction:number, fraction:number, percent:number}|null}
 *   Warning descriptor, or null when too little (or nothing) would be clamped.
 */
export function getDistributionRangeWarning(distribution, params, colMin, colMax) {
  const hasMin = colMin != null && isFinite(colMin);
  const hasMax = colMax != null && isFinite(colMax);
  if (!hasMin && !hasMax) return null;

  const p = params || {};
  const fr = estimateClampFractions(distribution, p, hasMin ? colMin : null, hasMax ? colMax : null);
  if (!fr) return null;

  const below = fr.below;
  const above = fr.above;
  const total = below + above;
  if (total < CLAMP_WARNING_THRESHOLD) return null;

  const belowMin = below >= CLAMP_SIDE_EPSILON;
  const aboveMax = above >= CLAMP_SIDE_EPSILON;
  if (!belowMin && !aboveMax) return null;

  // Distributions with bounded support (uniform, triangular) clamp an exact,
  // computable share, so the warning can quote a precise percentage. Unbounded
  // or heavy-tailed distributions (normal, lognormal, …) only ever yield an
  // estimate, so the warning is phrased as an approximate "meaningful share".
  const estimate = !DISTRIBUTION_CDFS[distribution].exact;

  return {
    belowMin,
    aboveMax,
    estimate,
    colMin: hasMin ? colMin : null,
    colMax: hasMax ? colMax : null,
    belowFraction: below,
    aboveFraction: above,
    fraction: clamp01(total),
    percent: Math.round(clamp01(total) * 100)
  };
}

/**
 * Per-side target tail used when widening a column's bounds: each side is pushed
 * out far enough that its clamped share drops to half of CLAMP_SIDE_EPSILON, so
 * the combined tail comfortably clears CLAMP_WARNING_THRESHOLD and the advisory
 * stops firing once the suggestion is applied.
 * @const {number}
 */
const WIDEN_TARGET_TAIL = CLAMP_SIDE_EPSILON / 2;

/**
 * Finds the loosest column bound (in one direction) whose tail share drops to or
 * below `target`, using an exponential outward search to bracket the answer and
 * then a binary search to tighten it. Direction-agnostic: `tail(x)` returns the
 * clamped share at candidate bound `x`, and `dir` is -1 to push the bound down
 * (column minimum) or +1 to push it up (column maximum).
 *
 * @param {function(number):number} tail - Clamped share at a candidate bound.
 * @param {number} start - The current bound (already over `target`).
 * @param {number} dir - -1 to widen downward, +1 to widen upward.
 * @param {number} target - Largest acceptable tail share at the new bound.
 * @returns {number} The widened bound.
 */
function searchWidenedBound(tail, start, dir, target) {
  let offset = Math.max(1, Math.abs(start) * 0.5);
  let x = start + dir * offset;
  let guard = 0;
  while (tail(x) > target && guard < 200) {
    offset *= 2;
    x = start + dir * offset;
    guard++;
  }
  // x is now "good" (tail <= target) and start is "bad" (tail > target); binary
  // search between them for the tightest bound that still clears the target.
  if (tail(x) > target) return x;
  let good = x;
  let bad = start;
  for (let i = 0; i < 60; i++) {
    const mid = (good + bad) / 2;
    if (tail(mid) <= target) good = mid; else bad = mid;
  }
  return good;
}

/**
 * Suggests widened column bounds that would stop `getDistributionRangeWarning`
 * from firing for the given distribution and parameters. Only the offending
 * side(s) are pushed out; a side that was unbounded (null) or already fits stays
 * untouched. Used by the demo "Generate data" dialog's one-click "Widen column
 * range" quick-fix.
 *
 * Discrete distributions get integer bounds (floor for min, ceil for max);
 * continuous ones are rounded outward to 3 decimals so the rounding never
 * reintroduces clamping.
 *
 * @param {string} distribution - Distribution name (key of DISTRIBUTION_CDFS).
 * @param {Object} params - Entered distribution parameters.
 * @param {number|null|undefined} colMin - Current `att.number.min`.
 * @param {number|null|undefined} colMax - Current `att.number.max`.
 * @returns {{min:(number|null), max:(number|null)}|null} New bounds, or null when
 *   no widening is possible/needed (no CDF, both sides unbounded, or nothing clamps).
 */
export function suggestWidenedBounds(distribution, params, colMin, colMax) {
  const entry = DISTRIBUTION_CDFS[distribution];
  if (!entry) return null;

  const hasMin = colMin != null && isFinite(colMin);
  const hasMax = colMax != null && isFinite(colMax);
  if (!hasMin && !hasMax) return null;

  const p = params || {};
  const cdf = (x) => entry.cdf(x, p, hasMin ? colMin : null, hasMax ? colMax : null);
  const tailBelow = (x) => clamp01(entry.discrete ? cdf(Math.ceil(x) - 1) : cdf(x));
  const tailAbove = (x) => clamp01(1 - cdf(x));

  let newMin = hasMin ? colMin : null;
  let newMax = hasMax ? colMax : null;

  if (hasMin && tailBelow(colMin) > WIDEN_TARGET_TAIL) {
    newMin = searchWidenedBound(tailBelow, colMin, -1, WIDEN_TARGET_TAIL);
  }
  if (hasMax && tailAbove(colMax) > WIDEN_TARGET_TAIL) {
    newMax = searchWidenedBound(tailAbove, colMax, 1, WIDEN_TARGET_TAIL);
  }

  // Round outward so the displayed/stored bounds are clean and the rounding can
  // only ever widen further (never tighten back into the clamped region).
  if (newMin != null && newMin !== colMin) {
    newMin = entry.discrete ? Math.floor(newMin) : Math.floor(newMin * 1000) / 1000;
  }
  if (newMax != null && newMax !== colMax) {
    newMax = entry.discrete ? Math.ceil(newMax) : Math.ceil(newMax * 1000) / 1000;
  }

  const minChanged = hasMin && newMin !== colMin;
  const maxChanged = hasMax && newMax !== colMax;
  if (!minChanged && !maxChanged) return null;

  return { min: newMin, max: newMax };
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
function generateReferenceCellValue(kind, att, myEntityName, myRowId, myAttName, reciprocalTargets) {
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
      mirrorReciprocalAssociation(p, myEntityName, String(myRowId), myAttName, reciprocalTargets);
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
function mirrorReciprocalAssociation(p, myEntityName, myRowId, myAttName, reciprocalTargets) {
  const counterpartJson = reciprocalTargets[p.entity];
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
function generateBundleValue(members, idCounter, myEntityName, myRowId, reciprocalTargets) {
  const obj = {};
  for (const m of members) {
    const name = bundleMemberName(m);
    if (!name) continue;
    const sub = bundleMemberSubMembers(m);
    if (sub.length > 0) {
      obj[name] = generateBundleValue(sub, idCounter, myEntityName, myRowId, reciprocalTargets);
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
        ? generateReferenceCellValue(memberKind, memberAtt, myEntityName, myRowId, name, reciprocalTargets)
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
 * Top-level IDs are negative local numbers below all existing IDs.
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
 * @param {Object} [reciprocalTargets] Isolated target copies for staging reciprocal links. Never defaults to live entities.
 * @returns {Array<Array>} Array of generated rows (each row is an array of cell values).
 */
export function generateDemoDataForEntity(st, count, columnConfig, reciprocalTargets = {}) {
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

  // Top-level demo rows are unsaved/local records, so they get negative ids
  // (the same convention as `getNextNegativeId` for manually added rows). This
  // makes the Sincronizar diff surface them as pending CREATE ops instead of
  // folding them into the baseline as already-server data. `negIdCounter` is
  // seeded below the smallest existing id so generated ids never collide with
  // existing rows (positive or negative). `idCounter` stays positive and is
  // reserved for nested member ids inside bundle/nested-relation cells.
  let negIdCounter = 0;

  const existingItems = st.relation.items || [];
  for (const row of existingItems) {
    if (myIdIdx !== -1) {
      const id = parseInt(row[myIdIdx]);
      if (!isNaN(id)) {
        if (id >= idCounter.value) idCounter.value = id + 1;
        if (id <= negIdCounter) negIdCounter = id - 1;
      }
    }
  }

  for (let r = 0; r < count; r++) {
    const row = new Array(colNames.length).fill(null);

    // Assign the negative local id up front so association/bundle columns can
    // mirror the correct owning-row id into their reciprocal links regardless
    // of column order.
    if (myIdIdx >= 0) {
      row[myIdIdx] = --negIdCounter;
    }

    for (let i = 0; i < colNames.length; i++) {
      const colName = colNames[i];
      const colDef = colDefs[i];
      const kind = resolveColumnKind(colDef);
      const att = (getAtt ? getAtt(st, i) : null) || {};
      const cfg = cfgMap[colName] || {};

      // The id column is pre-assigned above with a negative local id; never
      // overwrite it with the positive auto-increment generator.
      if (i === myIdIdx) {
        continue;
      }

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
        row[i] = generateBundleValue(getBundleMembersDef(att), idCounter, myEntityName, myRowId, reciprocalTargets);
        continue;
      }

      // Pointer/association kinds: link to real loaded records when resolvable,
      // otherwise leave explicitly empty. Lookups stay computed (left empty).
      // Associations also mirror the reciprocal link into the target record so
      // generated demo data is bidirectionally consistent.
      const refKind = resolveReferenceKind(kind, att);
      if (refKind) {
        const myRowId = (myIdIdx >= 0 && row[myIdIdx] != null) ? String(row[myIdIdx]) : null;
        row[i] = generateReferenceCellValue(refKind, att, myEntityName, myRowId, colName, reciprocalTargets);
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
      recommended: true,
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
            title: { pt: 'Chinês (aproximação)', en: 'Chinese (approximation)', es: 'Chino (aproximación)', fr: 'Chinois (approximation)', it: 'Cinese (approssimazione)', de: 'Chinesisch (Näherung)' },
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
