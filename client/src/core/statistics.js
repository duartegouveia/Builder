import { computeQuartile } from './utils.js';

let _deps = {};

/**
 * Injects external dependencies required by the statistics module.
 * Uses the shared dependency-injection pattern (_deps) consistent across the codebase.
 *
 * @param {Object} deps - Dependencies object containing:
 *   @param {Function} deps.getState - Returns the current relation state
 *   @param {Function} deps.getAtt - Retrieves attribute config for a column index
 *   @param {Function} deps.isMultiBehavior - Checks if a column uses multi-value behavior
 *   @param {Function} deps.getMultiBaseType - Extracts the base type from a multi-type string
 *   @param {Function} deps.isAttDateColumn - Checks if a column uses att-date (calendar-engine) dates
 *   @param {Function} deps.getAttDateNumeric - Converts an att-date value to a numeric representation (days)
 *   @param {Function} deps.numericToGregorianDisplay - Converts a numeric att-date value to a display string
 *
 * @note No validation is performed on the deps object; missing deps will cause
 *       runtime errors when calculateStatistics accesses them.
 */
export function setStatisticsDeps(deps) {
  _deps = deps;
}

/**
 * Calculates comprehensive descriptive statistics for a single column.
 * Dispatches to type-specific logic based on the column's resolved kind/type.
 *
 * Supported type branches:
 *   - Numeric (int, float, range, number): full descriptive stats including quartiles,
 *     outlier detection (IQR method), skewness, kurtosis
 *   - Date/datetime/time: temporal statistics with formatted output, supports both
 *     standard JS Date and att-date (calendar-engine) representations
 *   - Categorical (select, radio): frequency tables with cumulative distributions,
 *     entropy, Gini-Simpson diversity, IQV, variation ratio
 *   - String/textarea: unique value counts, top-5 frequencies, character-length statistics
 *     with full box-plot metrics; textarea adds line-count statistics
 *   - Boolean: true/false counts and percentages, plus full categorical metrics
 *   - Relation (nested): row-count statistics across nested relation values
 *
 * @param {number} colIdx - The column index to compute statistics for
 * @param {Object} [st] - The relation state; defaults to _deps.getState() if omitted
 * @returns {Object} stats - Statistics object; shape varies by column type. Always includes:
 *   @returns {number} stats.total - Total row count (or total flattened values for multi)
 *   @returns {number} stats.nonNull - Count of non-null values
 *   @returns {number} stats.nullCount - Count of null/undefined values
 *   @returns {string} stats.nullPercent - Null percentage formatted to 2 decimals
 *   @returns {boolean} stats.isMulti - Whether the column uses multi-value behavior
 *
 * @note EDGE CASE: When all values are null/undefined, numeric branches are skipped entirely,
 *       returning only base stats (total, nonNull=0, nullCount=total). No min/max/mean etc.
 * @note EDGE CASE: For a single numeric value, variance=0 and stdDev=0; skewness and kurtosis
 *       are not computed (require n>=3 and n>=4 respectively), which is correct.
 * @note EDGE CASE: Math.min/max(...nums) will throw RangeError for very large arrays (>~100k elements)
 *       due to argument spread limit. Consider using a loop-based approach for production scale.
 * @note POTENTIAL ISSUE (numeric mode): When multiple values share the max frequency, all are
 *       returned as modes. If ALL values are unique, every value is a mode — this is technically
 *       correct but may be surprising for consumers.
 * @note POTENTIAL ISSUE (date branch): stats.sum for dates is a raw millisecond sum, which has
 *       no meaningful interpretation. It's used only to derive stats.mean.
 * @note POTENTIAL ISSUE (kurtosis): The numeric branch uses excess kurtosis (subtracts 3),
 *       but the date and relation branches compute raw kurtosis (m4/variance^2) without
 *       subtracting 3, creating an inconsistency across type branches.
 * @note POTENTIAL ISSUE (textarea lineStats): Quartiles for line counts use a simple index-based
 *       method (Math.floor(n*p)) instead of the interpolating computeQuartile() used elsewhere,
 *       leading to slight inconsistency in quartile calculation.
 * @note POTENTIAL ISSUE (boolean): The freq map uses string keys 'true'/'false', but the
 *       input values are actual booleans. This works because Object keys are always strings,
 *       but the ternary coercion (v === true ? 'true' : 'false') treats any non-true value
 *       (including null that slipped through) as 'false'.
 */
export function calculateStatistics(colIdx, st) {
  if (!st) st = _deps.getState();
  const getAtt = _deps.getAtt;
  const isMultiBehavior = _deps.isMultiBehavior;
  const getMultiBaseType = _deps.getMultiBaseType;
  const isAttDateColumn = _deps.isAttDateColumn;
  const getAttDateNumeric = _deps.getAttDateNumeric;
  const numericToGregorianDisplay = _deps.numericToGregorianDisplay;

  let type = st.columnTypes[colIdx];
  let rawValues;
  const resolveDerivedCell = _deps.resolveDerivedCell;
  const isDerived = _deps.isDerivedColumn && _deps.isDerivedColumn(st, colIdx);
  if (isDerived && resolveDerivedCell) {
    // Derived/lookup columns store no raw cell; evaluate each row and use the
    // resolved presentation type so stats (and data bars) reflect computed values.
    rawValues = [];
    let presType = null;
    for (let i = 0; i < st.relation.items.length; i++) {
      const r = resolveDerivedCell(st, i, colIdx);
      if (!r) continue;
      if (presType === null && r.type) presType = r.type;
      if (!r.error && r.value !== null && r.value !== undefined) rawValues.push(r.value);
    }
    if (presType) type = presType;
  } else {
    rawValues = st.relation.items
      .map(row => row[colIdx])
      .filter(v => v !== null && v !== undefined);
  }
  
  const att = getAtt(st, colIdx);
  const isMulti = isMultiBehavior(type, att);
  
  let values;
  if (isMulti) {
    values = [];
    for (const v of rawValues) {
      if (Array.isArray(v)) {
        for (const item of v) {
          if (item !== null && item !== undefined) values.push(item);
        }
      } else {
        values.push(v);
      }
    }
  } else {
    values = rawValues;
  }
  
  const total = isMulti ? values.length : st.relation.items.length;
  const nonNull = values.length;
  const nullCount = isMulti ? 0 : (total - nonNull);
  
  const stats = {
    total,
    nonNull,
    nullCount,
    nullPercent: total > 0 ? ((nullCount / total) * 100).toFixed(2) : '0.00',
    isMulti
  };
  
  const baseType = getMultiBaseType(type);
  // Resolve the underlying base type for ALL aggregation branches, not just the
  // numeric one. When a column behaves as multi-value because its TARGET kind is
  // multi (e.g. a lookup whose resolved type is 'multi_string'), `type` still
  // reads as 'multi_*'. Comparing the raw 'multi_*' type below would skip the
  // string/select/boolean/date branches entirely, dropping the per-value
  // breakdown (unique count / top values). Collapsing `type` to its base type
  // keeps these branches reachable regardless of where the multi-ness comes from.
  type = baseType;
  if (baseType === 'int' || baseType === 'float' || baseType === 'range' || baseType === 'number') {
    const nums = values.map(v => {
      if (baseType === 'number' && v && typeof v === 'object' && 'value' in v) return typeof v.value === 'number' ? v.value : NaN;
      return Number(v);
    }).filter(n => !isNaN(n));
    if (nums.length > 0) {
      nums.sort((a, b) => a - b);
      
      stats.min = Math.min(...nums);
      stats.max = Math.max(...nums);
      stats.sum = nums.reduce((a, b) => a + b, 0);
      stats.mean = stats.sum / nums.length;
      
      const mid = Math.floor(nums.length / 2);
      stats.median = nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      
      const freq = {};
      nums.forEach(n => freq[n] = (freq[n] || 0) + 1);
      const maxFreq = Math.max(...Object.values(freq));
      stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number);
      
      const variance = nums.reduce((sum, n) => sum + Math.pow(n - stats.mean, 2), 0) / nums.length;
      stats.variance = variance;
      stats.stdDev = Math.sqrt(variance);
      
      stats.q1 = computeQuartile(nums, 0.25);
      stats.q3 = computeQuartile(nums, 0.75);
      stats.iqr = stats.q3 - stats.q1;
      
      const lowerWhisker = stats.q1 - 1.5 * stats.iqr;
      const upperWhisker = stats.q3 + 1.5 * stats.iqr;
      const lowerFar = stats.q1 - 3 * stats.iqr;
      const upperFar = stats.q3 + 3 * stats.iqr;
      
      stats.whiskerLow = nums.find(n => n >= lowerWhisker) ?? stats.min;
      stats.whiskerHigh = nums.slice().reverse().find(n => n <= upperWhisker) ?? stats.max;
      
      stats.normalPoints = nums.filter(n => n >= lowerWhisker && n <= upperWhisker);
      stats.outliers = nums.filter(n => (n < lowerWhisker && n >= lowerFar) || (n > upperWhisker && n <= upperFar));
      stats.farOutliers = nums.filter(n => n < lowerFar || n > upperFar);
      stats.allNumericValues = nums;
      
      const n = nums.length;
      if (n >= 3 && stats.stdDev > 0) {
        const m3 = nums.reduce((sum, x) => sum + Math.pow(x - stats.mean, 3), 0) / n;
        stats.skewness = m3 / Math.pow(stats.stdDev, 3);
      }
      
      if (n >= 4 && stats.stdDev > 0) {
        const m4 = nums.reduce((sum, x) => sum + Math.pow(x - stats.mean, 4), 0) / n;
        stats.kurtosis = m4 / Math.pow(stats.stdDev, 4) - 3;
      }
      
      stats.range = stats.max - stats.min;
    }
  } else if (type === 'date' || type === 'datetime' || type === 'time') {
    const isAttDate = isAttDateColumn(colIdx, st);
    let nums;
    if (isAttDate) {
      nums = values.map(v => getAttDateNumeric(v)).filter(n => n !== null && !isNaN(n));
    } else if (type === 'time') {
      nums = values.map(v => {
        const parts = String(v).split(':').map(Number);
        if (parts.length >= 2) {
          const hours = parts[0] || 0;
          const minutes = parts[1] || 0;
          const seconds = parts[2] || 0;
          return (hours * 3600 + minutes * 60 + seconds) * 1000;
        }
        return NaN;
      }).filter(n => !isNaN(n));
    } else {
      nums = values.map(v => new Date(v).getTime()).filter(n => !isNaN(n));
    }
    
    if (nums.length > 0) {
      nums.sort((a, b) => a - b);
      
      const formatValue = (val) => {
        if (isAttDate) {
          return numericToGregorianDisplay(val);
        } else if (type === 'time') {
          const totalSec = Math.floor(val / 1000);
          const h = Math.floor(totalSec / 3600);
          const m = Math.floor((totalSec % 3600) / 60);
          const s = totalSec % 60;
          return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        } else if (type === 'date') {
          return new Date(val).toISOString().split('T')[0];
        } else {
          return new Date(val).toISOString().replace('T', ' ').slice(0, 19);
        }
      };
      
      stats.min = formatValue(Math.min(...nums));
      stats.max = formatValue(Math.max(...nums));
      stats.sum = nums.reduce((a, b) => a + b, 0);
      stats.mean = formatValue(stats.sum / nums.length);
      
      const mid = Math.floor(nums.length / 2);
      const medianMs = nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      stats.median = formatValue(medianMs);
      
      const rangeMs = Math.max(...nums) - Math.min(...nums);
      if (isAttDate) {
        stats.range = `${rangeMs.toFixed(1)} days`;
      } else if (type === 'time') {
        stats.range = formatValue(rangeMs);
      } else {
        const rangeDays = rangeMs / (1000 * 60 * 60 * 24);
        stats.range = `${rangeDays.toFixed(1)} days`;
      }
      
      const meanMs = stats.sum / nums.length;
      const variance = nums.reduce((sum, n) => sum + Math.pow(n - meanMs, 2), 0) / nums.length;
      stats.variance = variance;
      stats.stdDev = Math.sqrt(variance);
      
      if (isAttDate) {
        stats.stdDevFormatted = `${stats.stdDev.toFixed(2)} days`;
      } else if (type === 'time') {
        stats.stdDevFormatted = formatValue(stats.stdDev);
      } else {
        const stdDevDays = stats.stdDev / (1000 * 60 * 60 * 24);
        stats.stdDevFormatted = `${stdDevDays.toFixed(2)} days`;
      }
      
      const q1Ms = computeQuartile(nums, 0.25);
      const q3Ms = computeQuartile(nums, 0.75);
      stats.q1 = formatValue(q1Ms);
      stats.q3 = formatValue(q3Ms);
      const iqrMs = q3Ms - q1Ms;
      if (isAttDate) {
        stats.iqr = `${iqrMs.toFixed(1)} days`;
      } else if (type === 'time') {
        stats.iqr = formatValue(iqrMs);
      } else {
        stats.iqr = `${(iqrMs / (1000 * 60 * 60 * 24)).toFixed(1)} days`;
      }
      stats.isAttDate = isAttDate;
      
      stats.allNumericValues = nums;
      stats.numMin = Math.min(...nums);
      stats.numMax = Math.max(...nums);
      stats.numQ1 = q1Ms;
      stats.numQ3 = q3Ms;
      stats.numMedian = medianMs;
      stats.numMean = meanMs;
      stats.numIqr = iqrMs;
      
      const whiskerLow = q1Ms - 1.5 * iqrMs;
      const whiskerHigh = q3Ms + 1.5 * iqrMs;
      stats.whiskerLow = Math.max(whiskerLow, stats.numMin);
      stats.whiskerHigh = Math.min(whiskerHigh, stats.numMax);
      stats.whiskerLowFormatted = formatValue(stats.whiskerLow);
      stats.whiskerHighFormatted = formatValue(stats.whiskerHigh);
      
      stats.normalPoints = nums.filter(n => n >= whiskerLow && n <= whiskerHigh);
      stats.outliers = nums.filter(n => (n < whiskerLow && n >= (q1Ms - 3 * iqrMs)) || (n > whiskerHigh && n <= (q3Ms + 3 * iqrMs)));
      const farLow = q1Ms - 3 * iqrMs;
      const farHigh = q3Ms + 3 * iqrMs;
      stats.farOutliers = nums.filter(n => n < farLow || n > farHigh);
      
      const m3 = nums.reduce((sum, n) => sum + Math.pow(n - meanMs, 3), 0) / nums.length;
      stats.skewness = stats.stdDev > 0 ? m3 / Math.pow(stats.stdDev, 3) : 0;
      
      const m4 = nums.reduce((sum, n) => sum + Math.pow(n - meanMs, 4), 0) / nums.length;
      stats.kurtosis = stats.variance > 0 ? (m4 / Math.pow(stats.variance, 2)) : 0;
      
      const freq = {};
      if (isAttDate) {
        values.forEach(v => {
          const n = getAttDateNumeric(v);
          if (n !== null) freq[n] = (freq[n] || 0) + 1;
        });
        const maxFreq = Math.max(...Object.values(freq));
        stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq).map(k => numericToGregorianDisplay(parseFloat(k)));
        stats.modeCount = maxFreq;
      } else {
        values.forEach(v => freq[v] = (freq[v] || 0) + 1);
        const maxFreq = Math.max(...Object.values(freq));
        stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq);
        stats.modeCount = maxFreq;
      }
    }
  } else if (type === 'select' || type === 'radio') {
    const freq = {};
    values.forEach(v => freq[v] = (freq[v] || 0) + 1);
    
    const k = Object.keys(freq).length;
    stats.categoryCount = k;
    
    const sortedDesc = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    const n = nonNull;
    
    stats.freqTableDesc = sortedDesc.map(([key, count]) => ({
      key,
      count,
      percent: ((count / n) * 100).toFixed(2),
      cumCount: 0,
      cumPercent: '0.00'
    }));
    
    let cumDesc = 0;
    for (let i = 0; i < stats.freqTableDesc.length; i++) {
      cumDesc += stats.freqTableDesc[i].count;
      stats.freqTableDesc[i].cumCount = cumDesc;
      stats.freqTableDesc[i].cumPercent = ((cumDesc / n) * 100).toFixed(2);
    }
    
    let cumAsc = 0;
    for (let i = stats.freqTableDesc.length - 1; i >= 0; i--) {
      cumAsc += stats.freqTableDesc[i].count;
      stats.freqTableDesc[i].cumAscCount = cumAsc;
      stats.freqTableDesc[i].cumAscPercent = ((cumAsc / n) * 100).toFixed(2);
    }
    
    stats.freqTableAsc = stats.freqTableDesc;
    
    const maxFreq = Math.max(...Object.values(freq));
    stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq);
    stats.modeCount = maxFreq;
    stats.modePercent = ((maxFreq / n) * 100).toFixed(2);
    
    const probabilities = Object.values(freq).map(c => c / n);
    stats.entropy = -probabilities.reduce((sum, p) => {
      if (p > 0) return sum + p * Math.log2(p);
      return sum;
    }, 0);
    stats.maxEntropy = Math.log2(k);
    stats.normalizedEntropy = k > 1 ? (stats.entropy / stats.maxEntropy) : 0;
    
    stats.giniSimpson = 1 - probabilities.reduce((sum, p) => sum + p * p, 0);
    
    stats.variationRatio = 1 - (maxFreq / n);
    
    if (k > 1) {
      const sumPSquared = probabilities.reduce((sum, p) => sum + p * p, 0);
      stats.iqv = (k / (k - 1)) * (1 - sumPSquared);
    } else {
      stats.iqv = 0;
    }
    
    stats.frequencies = freq;
  } else if (type === 'string' || type === 'textarea') {
    const freq = {};
    values.forEach(v => freq[v] = (freq[v] || 0) + 1);
    stats.uniqueCount = Object.keys(freq).length;
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    stats.topValues = sorted.slice(0, 5);
    
    const lengths = values.map(v => [...String(v)].length);
    lengths.sort((a, b) => a - b);
    
    if (lengths.length > 0) {
      stats.lengthStats = {};
      stats.lengthStats.allNumericValues = lengths;
      stats.lengthStats.min = Math.min(...lengths);
      stats.lengthStats.max = Math.max(...lengths);
      stats.lengthStats.sum = lengths.reduce((a, b) => a + b, 0);
      stats.lengthStats.mean = stats.lengthStats.sum / lengths.length;
      stats.lengthStats.range = stats.lengthStats.max - stats.lengthStats.min;
      
      const mid = Math.floor(lengths.length / 2);
      stats.lengthStats.median = lengths.length % 2 ? lengths[mid] : (lengths[mid - 1] + lengths[mid]) / 2;
      
      const lenFreq = {};
      lengths.forEach(v => lenFreq[v] = (lenFreq[v] || 0) + 1);
      const maxLenFreq = Math.max(...Object.values(lenFreq));
      stats.lengthStats.mode = Object.keys(lenFreq).filter(k => lenFreq[k] === maxLenFreq).map(Number);
      
      stats.lengthStats.variance = lengths.reduce((sum, n) => sum + Math.pow(n - stats.lengthStats.mean, 2), 0) / lengths.length;
      stats.lengthStats.stdDev = Math.sqrt(stats.lengthStats.variance);
      
      stats.lengthStats.q1 = computeQuartile(lengths, 0.25);
      stats.lengthStats.q3 = computeQuartile(lengths, 0.75);
      stats.lengthStats.iqr = stats.lengthStats.q3 - stats.lengthStats.q1;
      
      const whiskerLow = stats.lengthStats.q1 - 1.5 * stats.lengthStats.iqr;
      const whiskerHigh = stats.lengthStats.q3 + 1.5 * stats.lengthStats.iqr;
      stats.lengthStats.whiskerLow = Math.max(whiskerLow, stats.lengthStats.min);
      stats.lengthStats.whiskerHigh = Math.min(whiskerHigh, stats.lengthStats.max);
      
      stats.lengthStats.outliers = lengths.filter(n => n < whiskerLow || n > whiskerHigh);
      const farLow = stats.lengthStats.q1 - 3 * stats.lengthStats.iqr;
      const farHigh = stats.lengthStats.q3 + 3 * stats.lengthStats.iqr;
      stats.lengthStats.farOutliers = lengths.filter(n => n < farLow || n > farHigh);
      
      const m3 = lengths.reduce((sum, n) => sum + Math.pow(n - stats.lengthStats.mean, 3), 0) / lengths.length;
      stats.lengthStats.skewness = stats.lengthStats.stdDev > 0 ? m3 / Math.pow(stats.lengthStats.stdDev, 3) : 0;
      
      const m4 = lengths.reduce((sum, n) => sum + Math.pow(n - stats.lengthStats.mean, 4), 0) / lengths.length;
      stats.lengthStats.kurtosis = stats.lengthStats.variance > 0 ? (m4 / Math.pow(stats.lengthStats.variance, 2)) : 0;
    }
    
    if (type === 'textarea') {
      const lineCounts = values.map(v => String(v).split('\n').length);
      lineCounts.sort((a, b) => a - b);
      
      if (lineCounts.length > 0) {
        stats.lineStats = {};
        stats.lineStats.allNumericValues = lineCounts;
        stats.lineStats.min = Math.min(...lineCounts);
        stats.lineStats.max = Math.max(...lineCounts);
        stats.lineStats.sum = lineCounts.reduce((a, b) => a + b, 0);
        stats.lineStats.mean = stats.lineStats.sum / lineCounts.length;
        stats.lineStats.range = stats.lineStats.max - stats.lineStats.min;
        
        const midLine = Math.floor(lineCounts.length / 2);
        stats.lineStats.median = lineCounts.length % 2 ? lineCounts[midLine] : (lineCounts[midLine - 1] + lineCounts[midLine]) / 2;
        
        const lineFreq = {};
        lineCounts.forEach(v => lineFreq[v] = (lineFreq[v] || 0) + 1);
        const maxLineFreq = Math.max(...Object.values(lineFreq));
        stats.lineStats.mode = Object.keys(lineFreq).filter(k => lineFreq[k] === maxLineFreq).map(Number);
        
        stats.lineStats.variance = lineCounts.reduce((sum, n) => sum + Math.pow(n - stats.lineStats.mean, 2), 0) / lineCounts.length;
        stats.lineStats.stdDev = Math.sqrt(stats.lineStats.variance);
        
        const q1LineIdx = Math.floor(lineCounts.length * 0.25);
        const q3LineIdx = Math.floor(lineCounts.length * 0.75);
        stats.lineStats.q1 = lineCounts[q1LineIdx];
        stats.lineStats.q3 = lineCounts[q3LineIdx];
        stats.lineStats.iqr = stats.lineStats.q3 - stats.lineStats.q1;
        
        const whiskerLineLow = stats.lineStats.q1 - 1.5 * stats.lineStats.iqr;
        const whiskerLineHigh = stats.lineStats.q3 + 1.5 * stats.lineStats.iqr;
        stats.lineStats.whiskerLow = Math.max(whiskerLineLow, stats.lineStats.min);
        stats.lineStats.whiskerHigh = Math.min(whiskerLineHigh, stats.lineStats.max);
        
        stats.lineStats.outliers = lineCounts.filter(n => n < whiskerLineLow || n > whiskerLineHigh);
        const farLineLow = stats.lineStats.q1 - 3 * stats.lineStats.iqr;
        const farLineHigh = stats.lineStats.q3 + 3 * stats.lineStats.iqr;
        stats.lineStats.farOutliers = lineCounts.filter(n => n < farLineLow || n > farLineHigh);
        
        const m3Line = lineCounts.reduce((sum, n) => sum + Math.pow(n - stats.lineStats.mean, 3), 0) / lineCounts.length;
        stats.lineStats.skewness = stats.lineStats.stdDev > 0 ? m3Line / Math.pow(stats.lineStats.stdDev, 3) : 0;
        
        const m4Line = lineCounts.reduce((sum, n) => sum + Math.pow(n - stats.lineStats.mean, 4), 0) / lineCounts.length;
        stats.lineStats.kurtosis = stats.lineStats.variance > 0 ? (m4Line / Math.pow(stats.lineStats.variance, 2)) : 0;
      }
    }
  } else if (type === 'boolean') {
    const freq = {};
    values.forEach(v => {
      const key = v === true ? 'true' : 'false';
      freq[key] = (freq[key] || 0) + 1;
    });
    
    const trueCount = freq['true'] || 0;
    const falseCount = freq['false'] || 0;
    stats.trueCount = trueCount;
    stats.falseCount = falseCount;
    stats.truePercent = ((trueCount / nonNull) * 100).toFixed(1);
    stats.falsePercent = ((falseCount / nonNull) * 100).toFixed(1);
    
    const k = Object.keys(freq).length;
    stats.categoryCount = k;
    
    const n = nonNull;
    const sortedDesc = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    
    stats.freqTableDesc = sortedDesc.map(([key, count]) => ({
      key,
      count,
      percent: ((count / n) * 100).toFixed(2),
      cumCount: 0,
      cumPercent: '0.00'
    }));
    
    let cumDesc = 0;
    for (let i = 0; i < stats.freqTableDesc.length; i++) {
      cumDesc += stats.freqTableDesc[i].count;
      stats.freqTableDesc[i].cumCount = cumDesc;
      stats.freqTableDesc[i].cumPercent = ((cumDesc / n) * 100).toFixed(2);
    }
    
    let cumAsc = 0;
    for (let i = stats.freqTableDesc.length - 1; i >= 0; i--) {
      cumAsc += stats.freqTableDesc[i].count;
      stats.freqTableDesc[i].cumAscCount = cumAsc;
      stats.freqTableDesc[i].cumAscPercent = ((cumAsc / n) * 100).toFixed(2);
    }
    
    stats.freqTableAsc = stats.freqTableDesc;
    
    const maxFreq = Math.max(...Object.values(freq));
    stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq);
    stats.modeCount = maxFreq;
    stats.modePercent = ((maxFreq / n) * 100).toFixed(2);
    
    const probabilities = Object.values(freq).map(c => c / n);
    stats.entropy = -probabilities.reduce((sum, p) => {
      if (p > 0) return sum + p * Math.log2(p);
      return sum;
    }, 0);
    stats.maxEntropy = Math.log2(k);
    stats.normalizedEntropy = k > 1 ? (stats.entropy / stats.maxEntropy) : 0;
    
    stats.giniSimpson = 1 - probabilities.reduce((sum, p) => sum + p * p, 0);
    
    stats.variationRatio = 1 - (maxFreq / n);
    
    if (k > 1) {
      const sumPSquared = probabilities.reduce((sum, p) => sum + p * p, 0);
      stats.iqv = (k / (k - 1)) * (1 - sumPSquared);
    } else {
      stats.iqv = 0;
    }
    
    stats.frequencies = freq;
  } else if (type === 'relation') {
    const rowCounts = values.map(v => v?.items?.length || 0);
    
    if (rowCounts.length > 0) {
      rowCounts.sort((a, b) => a - b);
      
      stats.allNumericValues = rowCounts;
      stats.min = Math.min(...rowCounts);
      stats.max = Math.max(...rowCounts);
      stats.sum = rowCounts.reduce((a, b) => a + b, 0);
      stats.mean = stats.sum / rowCounts.length;
      stats.range = stats.max - stats.min;
      
      const mid = Math.floor(rowCounts.length / 2);
      stats.median = rowCounts.length % 2 ? rowCounts[mid] : (rowCounts[mid - 1] + rowCounts[mid]) / 2;
      
      const freq = {};
      rowCounts.forEach(v => freq[v] = (freq[v] || 0) + 1);
      const maxFreq = Math.max(...Object.values(freq));
      stats.mode = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number);
      
      stats.variance = rowCounts.reduce((sum, n) => sum + Math.pow(n - stats.mean, 2), 0) / rowCounts.length;
      stats.stdDev = Math.sqrt(stats.variance);
      
      stats.q1 = computeQuartile(rowCounts, 0.25);
      stats.q3 = computeQuartile(rowCounts, 0.75);
      stats.iqr = stats.q3 - stats.q1;
      
      const whiskerLow = stats.q1 - 1.5 * stats.iqr;
      const whiskerHigh = stats.q3 + 1.5 * stats.iqr;
      stats.whiskerLow = Math.max(whiskerLow, stats.min);
      stats.whiskerHigh = Math.min(whiskerHigh, stats.max);
      
      stats.outliers = rowCounts.filter(n => n < whiskerLow || n > whiskerHigh);
      const farLow = stats.q1 - 3 * stats.iqr;
      const farHigh = stats.q3 + 3 * stats.iqr;
      stats.farOutliers = rowCounts.filter(n => n < farLow || n > farHigh);
      
      const m3 = rowCounts.reduce((sum, n) => sum + Math.pow(n - stats.mean, 3), 0) / rowCounts.length;
      stats.skewness = stats.stdDev > 0 ? m3 / Math.pow(stats.stdDev, 3) : 0;
      
      const m4 = rowCounts.reduce((sum, n) => sum + Math.pow(n - stats.mean, 4), 0) / rowCounts.length;
      stats.kurtosis = stats.variance > 0 ? (m4 / Math.pow(stats.variance, 2)) : 0;
    }
  }
  
  return stats;
}
