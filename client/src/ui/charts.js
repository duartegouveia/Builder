const t = (k) => (window.t ? window.t(k) : k);
const tf = (k, v) => (window.tf ? window.tf(k, v) : k);

export function generateCategoricalHistogramSVG(stats, colName, colOptions) {
  if (!stats.freqTableDesc || stats.freqTableDesc.length === 0) return '';
  
  colOptions = colOptions || {};
  const data = stats.freqTableDesc;
  const maxCount = Math.max(...data.map(d => d.count));
  
  const barHeight = 24;
  const labelWidth = 200;
  const barMaxWidth = 280;
  const padding = { top: 10, bottom: 10, left: 10, right: 50 };
  const width = labelWidth + barMaxWidth + padding.left + padding.right;
  const height = data.length * barHeight + padding.top + padding.bottom;
  
  let svg = `<svg width="100%" viewBox="0 0 ${width} ${height}" class="histogram-svg" preserveAspectRatio="xMinYMin meet">`;
  
  data.forEach((item, i) => {
    const y = padding.top + i * barHeight;
    const barWidth = (item.count / maxCount) * barMaxWidth;
    const label = colOptions[item.key] || item.key;
    
    svg += `<rect x="${padding.left + labelWidth}" y="${y + 2}" width="${barWidth}" height="${barHeight - 4}" fill="rgba(74, 144, 226, 0.6)" rx="2"/>`;
    
    const displayLabel = label.length > 30 ? label.substring(0, 27) + '...' : label;
    svg += `<text x="${padding.left + labelWidth - 5}" y="${y + barHeight/2 + 4}" text-anchor="end" font-size="11" fill="#333"><title>${label}</title>${displayLabel}</text>`;
    
    svg += `<text x="${padding.left + labelWidth + barWidth + 4}" y="${y + barHeight/2 + 4}" text-anchor="start" font-size="10" fill="#666">${item.count}</text>`;
  });
  
  svg += `</svg>`;
  
  return `<div class="histogram-container">${svg}</div>`;
}

export function generateFrequencyTableHTML(stats, colName, colOptions) {
  colOptions = colOptions || {};
  const descData = stats.freqTableDesc;
  
  if (!descData || descData.length === 0) return '';
  
  let html = `<table class="freq-table">
    <thead>
      <tr>
        <th>${t('relation.stats.freq_value')}</th>
        <th>n</th>
        <th>%</th>
        <th>${t('relation.stats.freq_cum_down_n')}</th>
        <th>${t('relation.stats.freq_cum_down_pct')}</th>
        <th>${t('relation.stats.freq_cum_up_n')}</th>
        <th>${t('relation.stats.freq_cum_up_pct')}</th>
      </tr>
    </thead>
    <tbody>`;
  
  descData.forEach(item => {
    const label = colOptions[item.key] || item.key;
    const displayLabel = label.length > 12 ? label.substring(0, 10) + '...' : label;
    html += `<tr>
      <td title="${label}">${displayLabel}</td>
      <td>${item.count}</td>
      <td>${item.percent}%</td>
      <td>${item.cumCount}</td>
      <td>${item.cumPercent}%</td>
      <td>${item.cumAscCount ?? '—'}</td>
      <td>${item.cumAscPercent ?? '—'}%</td>
    </tr>`;
  });
  
  html += `</tbody></table>`;
  return html;
}

export function generateBooleanHistogramSVG(stats) {
  if (!stats.freqTableDesc || stats.freqTableDesc.length === 0) return '';
  
  const data = stats.freqTableDesc;
  const maxCount = Math.max(...data.map(d => d.count));
  
  const barHeight = 28;
  const labelWidth = 70;
  const barMaxWidth = 200;
  const padding = { top: 10, bottom: 10, left: 10, right: 120 };
  const width = labelWidth + barMaxWidth + padding.left + padding.right;
  const height = data.length * barHeight + padding.top + padding.bottom;
  
  let svg = `<svg width="100%" viewBox="0 0 ${width} ${height}" class="histogram-svg" preserveAspectRatio="xMinYMin meet">`;
  
  data.forEach((item, i) => {
    const y = padding.top + i * barHeight;
    const barWidth = (item.count / maxCount) * barMaxWidth;
    const label = item.key === 'true' ? '✓ True' : '✗ False';
    const color = item.key === 'true' ? 'rgba(34, 197, 94, 0.6)' : 'rgba(239, 68, 68, 0.6)';
    
    svg += `<rect x="${padding.left + labelWidth}" y="${y + 4}" width="${barWidth}" height="${barHeight - 8}" fill="${color}" rx="3"/>`;
    svg += `<text x="${padding.left + labelWidth - 5}" y="${y + barHeight/2 + 4}" text-anchor="end" font-size="12" fill="#333">${label}</text>`;
    svg += `<text x="${padding.left + labelWidth + barWidth + 4}" y="${y + barHeight/2 + 4}" text-anchor="start" font-size="11" fill="#666">${item.count} (${item.percent}%)</text>`;
  });
  
  svg += `</svg>`;
  
  return `<div class="histogram-container">${svg}</div>`;
}

export function generateBooleanFrequencyTableHTML(stats) {
  const descData = stats.freqTableDesc;
  
  if (!descData || descData.length === 0) return '';
  
  let html = `<table class="freq-table">
    <thead>
      <tr>
        <th>${t('relation.stats.freq_value')}</th>
        <th>n</th>
        <th>%</th>
        <th>${t('relation.stats.freq_cum_down_n')}</th>
        <th>${t('relation.stats.freq_cum_down_pct')}</th>
        <th>${t('relation.stats.freq_cum_up_n')}</th>
        <th>${t('relation.stats.freq_cum_up_pct')}</th>
      </tr>
    </thead>
    <tbody>`;
  
  descData.forEach(item => {
    const label = item.key === 'true' ? '✓ True' : '✗ False';
    html += `<tr>
      <td>${label}</td>
      <td>${item.count}</td>
      <td>${item.percent}%</td>
      <td>${item.cumCount}</td>
      <td>${item.cumPercent}%</td>
      <td>${item.cumAscCount ?? '—'}</td>
      <td>${item.cumAscPercent ?? '—'}%</td>
    </tr>`;
  });
  
  html += `</tbody></table>`;
  return html;
}

export function computeKDE(values, numPoints = 100) {
  if (!values || values.length < 2) return null;
  const n = values.length;
  const sorted = values.slice().sort((a, b) => a - b);
  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  const sigma = Math.sqrt(sorted.reduce((s, v) => s + (v - mean) * (v - mean), 0) / n);
  if (sigma === 0) return null;
  const h = 1.06 * sigma * Math.pow(n, -0.2);
  if (h === 0) return null;
  const minVal = sorted[0];
  const maxVal = sorted[sorted.length - 1];
  const pad = (maxVal - minVal) * 0.05 || 1;
  const lo = minVal - pad;
  const hi = maxVal + pad;
  const step = (hi - lo) / (numPoints - 1);
  const SQRT_2PI = Math.sqrt(2 * Math.PI);
  const points = [];
  let maxDensity = 0;
  for (let i = 0; i < numPoints; i++) {
    const x = lo + i * step;
    let density = 0;
    for (let j = 0; j < n; j++) {
      const u = (x - sorted[j]) / h;
      density += Math.exp(-u * u / 2) / SQRT_2PI;
    }
    density /= (n * h);
    if (density > maxDensity) maxDensity = density;
    points.push({ x, density });
  }
  return { points, maxDensity };
}

export function generateViolinSVGPath(kde, scaleY, centerX, maxHalfWidth) {
  if (!kde || kde.maxDensity === 0) return '';
  const pts = kde.points;
  let rightPath = '';
  let leftPath = '';
  for (let i = 0; i < pts.length; i++) {
    const y = scaleY(pts[i].x);
    const w = (pts[i].density / kde.maxDensity) * maxHalfWidth;
    const rx = centerX + w;
    const lx = centerX - w;
    if (i === 0) {
      rightPath += `M${rx.toFixed(1)},${y.toFixed(1)}`;
      leftPath = `L${lx.toFixed(1)},${y.toFixed(1)}`;
    } else {
      rightPath += ` L${rx.toFixed(1)},${y.toFixed(1)}`;
      leftPath = `L${lx.toFixed(1)},${y.toFixed(1)} ` + leftPath;
    }
  }
  const lastY = scaleY(pts[pts.length - 1].x);
  const lastLx = centerX - (pts[pts.length - 1].density / kde.maxDensity) * maxHalfWidth;
  leftPath = `L${lastLx.toFixed(1)},${lastY.toFixed(1)} ` + leftPath;
  return `<path d="${rightPath} ${leftPath} Z" fill="rgba(138, 43, 226, 0.25)" stroke="rgba(138, 43, 226, 0.6)" stroke-width="1"/>`;
}

export function generateStatsExplanationsHTML(type) {
  let explanations = [];
  
  explanations.push({ term: t('relation.stats.explain_total_records'), def: t('relation.stats.explain_total_records_desc') });
  explanations.push({ term: t('relation.stats.explain_non_null'), def: t('relation.stats.explain_non_null_desc') });
  
  if (type === 'int' || type === 'float' || type === 'range' || type === 'number' || type === 'date' || type === 'datetime' || type === 'time' || type === 'relation') {
    explanations.push({ term: t('relation.stats.explain_min_max'), def: t('relation.stats.explain_min_max_desc') });
    explanations.push({ term: t('relation.stats.explain_range'), def: t('relation.stats.explain_range_desc') });
    explanations.push({ term: t('relation.stats.explain_mean'), def: t('relation.stats.explain_mean_desc') });
    explanations.push({ term: t('relation.stats.explain_median'), def: t('relation.stats.explain_median_desc') });
    explanations.push({ term: t('relation.stats.explain_mode'), def: t('relation.stats.explain_mode_desc') });
    explanations.push({ term: t('relation.stats.explain_stddev'), def: t('relation.stats.explain_stddev_desc') });
    explanations.push({ term: t('relation.stats.explain_variance'), def: t('relation.stats.explain_variance_desc') });
    explanations.push({ term: t('relation.stats.explain_q1'), def: t('relation.stats.explain_q1_desc') });
    explanations.push({ term: t('relation.stats.explain_q3'), def: t('relation.stats.explain_q3_desc') });
    explanations.push({ term: t('relation.stats.explain_iqr'), def: t('relation.stats.explain_iqr_desc') });
    explanations.push({ term: t('relation.stats.explain_outliers'), def: t('relation.stats.explain_outliers_desc') });
    explanations.push({ term: t('relation.stats.explain_far_outliers'), def: t('relation.stats.explain_far_outliers_desc') });
    explanations.push({ term: t('relation.stats.explain_skewness'), def: t('relation.stats.explain_skewness_desc') });
    explanations.push({ term: t('relation.stats.explain_kurtosis'), def: t('relation.stats.explain_kurtosis_desc') });
  }
  
  if (type === 'select' || type === 'radio' || type === 'boolean') {
    explanations.push({ term: t('relation.stats.explain_categories'), def: t('relation.stats.explain_categories_desc') });
    explanations.push({ term: t('relation.stats.explain_mode_cat'), def: t('relation.stats.explain_mode_cat_desc') });
    explanations.push({ term: t('relation.stats.explain_mode_count'), def: t('relation.stats.explain_mode_count_desc') });
    explanations.push({ term: t('relation.stats.explain_variation_ratio'), def: t('relation.stats.explain_variation_ratio_desc') });
    explanations.push({ term: t('relation.stats.explain_entropy'), def: t('relation.stats.explain_entropy_desc') });
    explanations.push({ term: t('relation.stats.explain_max_entropy'), def: t('relation.stats.explain_max_entropy_desc') });
    explanations.push({ term: t('relation.stats.explain_normalized_entropy'), def: t('relation.stats.explain_normalized_entropy_desc') });
    explanations.push({ term: t('relation.stats.explain_gini_simpson'), def: t('relation.stats.explain_gini_simpson_desc') });
    explanations.push({ term: t('relation.stats.explain_iqv'), def: t('relation.stats.explain_iqv_desc') });
  }
  
  if (type === 'string' || type === 'textarea') {
    explanations.push({ term: t('relation.stats.explain_unique_values'), def: t('relation.stats.explain_unique_values_desc') });
    explanations.push({ term: t('relation.stats.explain_length_stats'), def: t('relation.stats.explain_length_stats_desc') });
    if (type === 'textarea') {
      explanations.push({ term: t('relation.stats.explain_line_stats'), def: t('relation.stats.explain_line_stats_desc') });
    }
  }
  
  let html = '<div class="stats-explanations">';
  html += '<details><summary>' + t('relation.stats.what_do_values_mean') + '</summary>';
  html += '<dl class="stats-definitions">';
  explanations.forEach(e => {
    html += '<dt>' + e.term + '</dt><dd>' + e.def + '</dd>';
  });
  html += '</dl></details></div>';
  
  return html;
}

export function downloadBoxPlotImage(svgEl, format, title) {
  const container = svgEl.closest('.boxplot-container');
  const violinCheckbox = container ? container.querySelector('.violin-checkbox') : null;
  const showViolin = violinCheckbox ? violinCheckbox.checked : true;

  const svgClone = svgEl.cloneNode(true);
  if (!showViolin) {
    const violinG = svgClone.querySelector('.violin-overlay');
    if (violinG) violinG.remove();
  }

  const w = parseInt(svgClone.getAttribute('width')) || 350;
  const h = parseInt(svgClone.getAttribute('height')) || 180;
  svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const svgData = new XMLSerializer().serializeToString(svgClone);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const fileName = (title || 'boxplot').replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_');
    canvas.toBlob((blob) => {
      if (blob) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${fileName}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    }, 'image/png');
  };
  img.src = url;
}

export function deOverlapLabels(labels, minGap) {
  if (labels.length <= 1) return labels;
  labels.sort((a, b) => a.y - b.y);
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (let i = 1; i < labels.length; i++) {
      const gap = labels[i].y - labels[i - 1].y;
      if (gap < minGap) {
        const shift = (minGap - gap) / 2;
        labels[i - 1].y -= shift;
        labels[i].y += shift;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return labels;
}

export function generateBoxPlotSVG(stats) {
    if (!stats.allNumericValues || stats.allNumericValues.length === 0) return '';
    
    const uid = 'vp_' + Math.random().toString(36).substr(2, 8);
    const width = 595;
    const height = 306;
    const padding = { top: 26, bottom: 42, left: 76, right: 26 };
    const plotHeight = height - padding.top - padding.bottom;
    const scatterX = 119;
    const boxX = 196;
    const boxWidth = 51;
    const labelX = 306;
    
    const min = stats.min;
    const max = stats.max;
    const range = max - min || 1;
    
    const scaleY = (val) => padding.top + plotHeight - ((val - min) / range) * plotHeight;
    
    const fmtVal = (v) => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : String(v);
    
    const kde = computeKDE(stats.allNumericValues);
    const violinCenterX = boxX + boxWidth / 2;
    const maxHalfWidth = boxWidth * 1.4;
    const violinPath = kde ? generateViolinSVGPath(kde, scaleY, violinCenterX, maxHalfWidth) : '';
    
    let svg = `<svg width="${width}" height="${height}" class="boxplot-svg">`;
    
    svg += `<line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="#666" stroke-width="1"/>`;
    
    const tickValues = [min, stats.q1, stats.median, stats.q3, max];
    const leftLabels = tickValues.map(val => ({ y: scaleY(val) + 4, text: fmtVal(val), origY: scaleY(val) }));
    deOverlapLabels(leftLabels, 17);
    leftLabels.forEach((lbl) => {
      svg += `<line x1="${padding.left - 5}" y1="${lbl.origY}" x2="${padding.left}" y2="${lbl.origY}" stroke="#666" stroke-width="1"/>`;
      svg += `<text x="${padding.left - 7}" y="${lbl.y}" text-anchor="end" font-size="11" fill="#888">${lbl.text}</text>`;
    });
    
    const jitterRange = 26;
    stats.allNumericValues.forEach((val) => {
      const y = scaleY(val);
      const jitter = (Math.random() - 0.5) * jitterRange;
      const x = scatterX + jitter;
      
      let color = 'rgba(74, 144, 226, 0.15)';
      if (stats.farOutliers.includes(val)) {
        color = 'rgba(220, 53, 69, 0.5)';
      } else if (stats.outliers.includes(val)) {
        color = 'rgba(255, 152, 0, 0.5)';
      }
      
      svg += `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`;
    });
    
    if (violinPath) {
      svg += `<g class="violin-overlay" data-violin-id="${uid}">${violinPath}</g>`;
    }
    
    const q1Y = scaleY(stats.q1);
    const q3Y = scaleY(stats.q3);
    const medianY = scaleY(stats.median);
    const whiskerLowY = scaleY(stats.whiskerLow);
    const whiskerHighY = scaleY(stats.whiskerHigh);
    
    svg += `<line x1="${boxX + boxWidth/2}" y1="${whiskerHighY}" x2="${boxX + boxWidth/2}" y2="${q3Y}" stroke="#4a90e2" stroke-width="1.7"/>`;
    svg += `<line x1="${boxX + boxWidth/2}" y1="${q1Y}" x2="${boxX + boxWidth/2}" y2="${whiskerLowY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<line x1="${boxX + boxWidth/4}" y1="${whiskerHighY}" x2="${boxX + 3*boxWidth/4}" y2="${whiskerHighY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    svg += `<line x1="${boxX + boxWidth/4}" y1="${whiskerLowY}" x2="${boxX + 3*boxWidth/4}" y2="${whiskerLowY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<rect x="${boxX}" y="${q3Y}" width="${boxWidth}" height="${q1Y - q3Y}" fill="rgba(74, 144, 226, 0.3)" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<line x1="${boxX}" y1="${medianY}" x2="${boxX + boxWidth}" y2="${medianY}" stroke="#2563eb" stroke-width="2.5"/>`;
    
    const meanY = scaleY(stats.mean);
    svg += `<polygon points="${boxX + boxWidth/2},${meanY - 6} ${boxX + boxWidth/2 + 6},${meanY} ${boxX + boxWidth/2},${meanY + 6} ${boxX + boxWidth/2 - 6},${meanY}" fill="#22c55e" stroke="#16a34a" stroke-width="1.3"/>`;
    
    const annotationStyle = 'font-size="11" fill="#666"';
    const rightLabels = [
      { y: whiskerHighY + 4, text: `${t('relation.stats.boxplot_upper')}: ${fmtVal(stats.whiskerHigh)}`, origY: whiskerHighY },
      { y: q3Y + 4, text: `Q3 (75%): ${fmtVal(stats.q3)}`, origY: q3Y },
      { y: medianY + 4, text: `${t('relation.stats.boxplot_median')}: ${fmtVal(stats.median)}`, origY: medianY },
      { y: q1Y + 4, text: `Q1 (25%): ${fmtVal(stats.q1)}`, origY: q1Y },
      { y: whiskerLowY + 4, text: `${t('relation.stats.boxplot_lower')}: ${fmtVal(stats.whiskerLow)}`, origY: whiskerLowY }
    ];
    deOverlapLabels(rightLabels, 17);
    const guideEndX = labelX - 7;
    rightLabels.forEach(lbl => {
      svg += `<line x1="${boxX + boxWidth}" y1="${lbl.origY}" x2="${guideEndX}" y2="${lbl.origY}" stroke="#bbb" stroke-width="1" stroke-dasharray="3,3"/>`;
      if (Math.abs(lbl.y - lbl.origY) > 1) {
        svg += `<line x1="${guideEndX}" y1="${lbl.origY}" x2="${labelX}" y2="${lbl.y - 4}" stroke="#bbb" stroke-width="1" stroke-dasharray="3,3"/>`;
      }
      svg += `<text x="${labelX}" y="${lbl.y}" ${annotationStyle}>${lbl.text}</text>`;
    });
    
    stats.outliers.forEach(val => {
      const y = scaleY(val);
      svg += `<circle cx="${boxX + boxWidth/2}" cy="${y}" r="5" fill="none" stroke="#ff9800" stroke-width="1.7"/>`;
    });
    
    stats.farOutliers.forEach(val => {
      const y = scaleY(val);
      svg += `<circle cx="${boxX + boxWidth/2}" cy="${y}" r="5" fill="none" stroke="#dc3545" stroke-width="2"/>`;
      svg += `<line x1="${boxX + boxWidth/2 - 3}" y1="${y - 3}" x2="${boxX + boxWidth/2 + 3}" y2="${y + 3}" stroke="#dc3545" stroke-width="1.7"/>`;
      svg += `<line x1="${boxX + boxWidth/2 - 3}" y1="${y + 3}" x2="${boxX + boxWidth/2 + 3}" y2="${y - 3}" stroke="#dc3545" stroke-width="1.7"/>`;
    });
    
    svg += `<text x="${scatterX}" y="${height - 12}" text-anchor="middle" font-size="12" fill="#888">${t('relation.stats.boxplot_points')}</text>`;
    svg += `<text x="${boxX + boxWidth/2}" y="${height - 12}" text-anchor="middle" font-size="12" fill="#888">${t('relation.stats.boxplot_box')}</text>`;
    
    svg += `</svg>`;
    
    const nNormal = stats.normalPoints ? stats.normalPoints.length : 0;
    const nOutlier = stats.outliers ? stats.outliers.length : 0;
    const nFar = stats.farOutliers ? stats.farOutliers.length : 0;
    let legend = `<div class="boxplot-legend">
      <span><span class="legend-dot legend-normal"></span>${t('relation.stats.legend_normal_point')}: #${nNormal}</span>
      <span><span class="legend-dot legend-outlier"></span>${t('relation.stats.legend_outlier')}: #${nOutlier}</span>
      <span><span class="legend-dot legend-far"></span>${t('relation.stats.legend_far_outlier')}: #${nFar}</span>
      <span><span class="legend-diamond"></span>${t('relation.stats.legend_mean')}: ${fmtVal(stats.mean)}</span>
    </div>`;
    
    let violinCheckbox = '';
    if (violinPath) {
      violinCheckbox = `<div class="violin-toggle-row">
        <label class="violin-toggle-label"><input type="checkbox" checked data-violin-toggle="${uid}" class="violin-checkbox" data-testid="checkbox-violin-toggle"/>${t('relation.stats.violin_plot')}</label>
        <span class="info-badge violin-info-badge" data-info-text="${t('relation.stats.violin_info')}" title="Click for info">i</span>
      </div>`;
    }
    
    let downloadBtns = `<div class="boxplot-download-row">
      <button class="btn btn-sm btn-outline boxplot-download-btn" data-format="png" data-uid="${uid}" data-testid="btn-download-png">${t('relation.stats.download_png')}</button>
    </div>`;
    
    return `<div class="boxplot-container" data-boxplot-uid="${uid}">${violinCheckbox}${svg}${legend}${downloadBtns}</div>`;
  }

export function generateSkewnessSVG(skewness) {
  if (skewness === null || skewness === undefined) return '';
  
  const width = 160;
  const height = 60;
  const centerX = width / 2;
  const baseY = height - 10;
  
  const clampedSkew = Math.max(-3, Math.min(3, skewness));
  
  const normalPoints = [];
  for (let x = 0; x <= width; x += 2) {
    const u = (x - centerX) / 30;
    const y = baseY - 35 * Math.exp(-u * u / 2);
    normalPoints.push(`${x},${y}`);
  }
  
  const skewedPoints = [];
  for (let x = 0; x <= width; x += 2) {
    const u = (x - centerX) / 30;
    const shift = -clampedSkew * 0.3;
    const adjustedT = u - shift;
    const asymmetry = 1 + clampedSkew * adjustedT * 0.15;
    const y = baseY - 35 * Math.exp(-adjustedT * adjustedT / 2) * Math.max(0.2, asymmetry);
    skewedPoints.push(`${x},${y}`);
  }
  
  let svg = `<svg width="${width}" height="${height}" class="shape-svg">`;
  
  svg += `<line x1="10" y1="${baseY}" x2="${width-10}" y2="${baseY}" stroke="#ddd" stroke-width="1"/>`;
  
  svg += `<polyline points="${normalPoints.join(' ')}" fill="none" stroke="#aaa" stroke-width="1.5" stroke-dasharray="3,2"/>`;
  
  svg += `<polyline points="${skewedPoints.join(' ')}" fill="none" stroke="#4a90e2" stroke-width="2"/>`;
  
  svg += `<line x1="${centerX}" y1="${baseY - 40}" x2="${centerX}" y2="${baseY}" stroke="#ddd" stroke-width="1" stroke-dasharray="2,2"/>`;
  
  svg += `</svg>`;
  
  let interpretation = t('relation.stats.symmetric');
  if (skewness > 0.5) interpretation = t('relation.stats.right_skewed');
  else if (skewness < -0.5) interpretation = t('relation.stats.left_skewed');
  
  return `
    <div class="shape-chart">
      <div class="shape-chart-title">${t('relation.stats.skewness_title')}: ${skewness.toFixed(3)}</div>
      ${svg}
      <div class="shape-chart-legend">
        <span class="legend-line legend-normal-line"></span> ${t('relation.stats.legend_normal')} (0)
        <span class="legend-line legend-data-line"></span> ${t('relation.stats.legend_data')}
      </div>
      <div class="shape-interpretation">${interpretation}</div>
    </div>
  `;
}

export function generateKurtosisSVG(kurtosis) {
  if (kurtosis === null || kurtosis === undefined) return '';
  
  const width = 160;
  const height = 60;
  const centerX = width / 2;
  const baseY = height - 10;
  
  const excessKurtosis = kurtosis - 3;
  const clampedKurt = Math.max(-3, Math.min(6, excessKurtosis));
  
  const normalPoints = [];
  for (let x = 0; x <= width; x += 2) {
    const u = (x - centerX) / 30;
    const y = baseY - 35 * Math.exp(-u * u / 2);
    normalPoints.push(`${x},${y}`);
  }
  
  const kurtPoints = [];
  for (let x = 0; x <= width; x += 2) {
    const u = (x - centerX) / 30;
    const peakFactor = 1 + clampedKurt * 0.08;
    const tailFactor = 1 + clampedKurt * 0.05;
    const exponent = 2 / (1 + clampedKurt * 0.1);
    const y = baseY - 35 * peakFactor * Math.exp(-Math.pow(Math.abs(u), exponent) * tailFactor / 2);
    kurtPoints.push(`${x},${y}`);
  }
  
  let svg = `<svg width="${width}" height="${height}" class="shape-svg">`;
  
  svg += `<line x1="10" y1="${baseY}" x2="${width-10}" y2="${baseY}" stroke="#ddd" stroke-width="1"/>`;
  
  svg += `<polyline points="${normalPoints.join(' ')}" fill="none" stroke="#aaa" stroke-width="1.5" stroke-dasharray="3,2"/>`;
  
  svg += `<polyline points="${kurtPoints.join(' ')}" fill="none" stroke="#4a90e2" stroke-width="2"/>`;
  
  svg += `</svg>`;
  
  let interpretation = t('relation.stats.mesokurtic');
  if (excessKurtosis > 1) interpretation = t('relation.stats.leptokurtic');
  else if (excessKurtosis < -1) interpretation = t('relation.stats.platykurtic');
  
  return `
    <div class="shape-chart">
      <div class="shape-chart-title">${t('relation.stats.kurtosis_title')}: ${kurtosis.toFixed(3)} (${t('relation.stats.excess')}: ${excessKurtosis.toFixed(3)})</div>
      ${svg}
      <div class="shape-chart-legend">
        <span class="legend-line legend-normal-line"></span> ${t('relation.stats.legend_normal')} (3)
        <span class="legend-line legend-data-line"></span> ${t('relation.stats.legend_data')}
      </div>
      <div class="shape-interpretation">${interpretation}</div>
    </div>
  `;
}

export function generateDateTimeBoxPlotSVG(stats, type) {
    if (!stats.allNumericValues || stats.allNumericValues.length === 0) return '';
    
    const uid = 'vp_' + Math.random().toString(36).substr(2, 8);
    const width = 595;
    const height = 306;
    const padding = { top: 26, bottom: 42, left: 76, right: 26 };
    const plotHeight = height - padding.top - padding.bottom;
    const scatterX = 119;
    const boxX = 196;
    const boxWidth = 51;
    const labelX = 306;
    
    const min = stats.numMin;
    const max = stats.numMax;
    const range = max - min || 1;
    
    const scaleY = (val) => padding.top + plotHeight - ((val - min) / range) * plotHeight;
    
    const kde = computeKDE(stats.allNumericValues);
    const violinCenterX = boxX + boxWidth / 2;
    const maxHalfWidth = boxWidth * 1.4;
    const violinPath = kde ? generateViolinSVGPath(kde, scaleY, violinCenterX, maxHalfWidth) : '';
    
    let svg = `<svg width="${width}" height="${height}" class="boxplot-svg">`;
    
    svg += `<line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="#666" stroke-width="1"/>`;
    
    const jitterRange = 26;
    stats.allNumericValues.forEach((val) => {
      const y = scaleY(val);
      const jitter = (Math.random() - 0.5) * jitterRange;
      const x = scatterX + jitter;
      
      let color = 'rgba(74, 144, 226, 0.15)';
      if (stats.farOutliers.includes(val)) {
        color = 'rgba(220, 53, 69, 0.5)';
      } else if (stats.outliers.includes(val)) {
        color = 'rgba(255, 152, 0, 0.5)';
      }
      
      svg += `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`;
    });
    
    if (violinPath) {
      svg += `<g class="violin-overlay" data-violin-id="${uid}">${violinPath}</g>`;
    }
    
    const q1Y = scaleY(stats.numQ1);
    const q3Y = scaleY(stats.numQ3);
    const medianY = scaleY(stats.numMedian);
    const whiskerLowY = scaleY(stats.whiskerLow);
    const whiskerHighY = scaleY(stats.whiskerHigh);
    
    svg += `<line x1="${boxX + boxWidth/2}" y1="${whiskerHighY}" x2="${boxX + boxWidth/2}" y2="${q3Y}" stroke="#4a90e2" stroke-width="1.7"/>`;
    svg += `<line x1="${boxX + boxWidth/2}" y1="${q1Y}" x2="${boxX + boxWidth/2}" y2="${whiskerLowY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<line x1="${boxX + boxWidth/4}" y1="${whiskerHighY}" x2="${boxX + 3*boxWidth/4}" y2="${whiskerHighY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    svg += `<line x1="${boxX + boxWidth/4}" y1="${whiskerLowY}" x2="${boxX + 3*boxWidth/4}" y2="${whiskerLowY}" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<rect x="${boxX}" y="${q3Y}" width="${boxWidth}" height="${q1Y - q3Y}" fill="rgba(74, 144, 226, 0.3)" stroke="#4a90e2" stroke-width="1.7"/>`;
    
    svg += `<line x1="${boxX}" y1="${medianY}" x2="${boxX + boxWidth}" y2="${medianY}" stroke="#2563eb" stroke-width="2.5"/>`;
    
    const meanY = scaleY(stats.numMean);
    svg += `<polygon points="${boxX + boxWidth/2},${meanY - 6} ${boxX + boxWidth/2 + 6},${meanY} ${boxX + boxWidth/2},${meanY + 6} ${boxX + boxWidth/2 - 6},${meanY}" fill="#22c55e" stroke="#16a34a" stroke-width="1.3"/>`;
    
    const wHighFmt = stats.whiskerHighFormatted || '';
    const wLowFmt = stats.whiskerLowFormatted || '';
    const annotationStyle = 'font-size="11" fill="#666"';
    const rightLabels = [
      { y: whiskerHighY + 4, text: `${t('relation.stats.boxplot_upper')}: ${wHighFmt}`, origY: whiskerHighY },
      { y: q3Y + 4, text: `Q3 (75%): ${stats.q3}`, origY: q3Y },
      { y: medianY + 4, text: `${t('relation.stats.boxplot_median')}: ${stats.median}`, origY: medianY },
      { y: q1Y + 4, text: `Q1 (25%): ${stats.q1}`, origY: q1Y },
      { y: whiskerLowY + 4, text: `${t('relation.stats.boxplot_lower')}: ${wLowFmt}`, origY: whiskerLowY }
    ];
    deOverlapLabels(rightLabels, 17);
    const guideEndX = labelX - 7;
    rightLabels.forEach(lbl => {
      svg += `<line x1="${boxX + boxWidth}" y1="${lbl.origY}" x2="${guideEndX}" y2="${lbl.origY}" stroke="#bbb" stroke-width="1" stroke-dasharray="3,3"/>`;
      if (Math.abs(lbl.y - lbl.origY) > 1) {
        svg += `<line x1="${guideEndX}" y1="${lbl.origY}" x2="${labelX}" y2="${lbl.y - 4}" stroke="#bbb" stroke-width="1" stroke-dasharray="3,3"/>`;
      }
      svg += `<text x="${labelX}" y="${lbl.y}" ${annotationStyle}>${lbl.text}</text>`;
    });
    
    stats.outliers.forEach(val => {
      const y = scaleY(val);
      svg += `<circle cx="${boxX + boxWidth/2}" cy="${y}" r="5" fill="none" stroke="#ff9800" stroke-width="1.7"/>`;
    });
    
    stats.farOutliers.forEach(val => {
      const y = scaleY(val);
      svg += `<circle cx="${boxX + boxWidth/2}" cy="${y}" r="5" fill="none" stroke="#dc3545" stroke-width="2"/>`;
      svg += `<line x1="${boxX + boxWidth/2 - 3}" y1="${y - 3}" x2="${boxX + boxWidth/2 + 3}" y2="${y + 3}" stroke="#dc3545" stroke-width="1.7"/>`;
      svg += `<line x1="${boxX + boxWidth/2 - 3}" y1="${y + 3}" x2="${boxX + boxWidth/2 + 3}" y2="${y - 3}" stroke="#dc3545" stroke-width="1.7"/>`;
    });
    
    svg += `<text x="${scatterX}" y="${height - 12}" text-anchor="middle" font-size="12" fill="#888">${t('relation.stats.boxplot_points')}</text>`;
    svg += `<text x="${boxX + boxWidth/2}" y="${height - 12}" text-anchor="middle" font-size="12" fill="#888">${t('relation.stats.boxplot_box')}</text>`;
    
    svg += `</svg>`;
    
    const nNormal = stats.normalPoints ? stats.normalPoints.length : 0;
    const nOutlier = stats.outliers ? stats.outliers.length : 0;
    const nFar = stats.farOutliers ? stats.farOutliers.length : 0;
    let legend = `<div class="boxplot-legend">
      <span><span class="legend-dot legend-normal"></span>${t('relation.stats.legend_normal_point')}: #${nNormal}</span>
      <span><span class="legend-dot legend-outlier"></span>${t('relation.stats.legend_outlier')}: #${nOutlier}</span>
      <span><span class="legend-dot legend-far"></span>${t('relation.stats.legend_far_outlier')}: #${nFar}</span>
      <span><span class="legend-diamond"></span>${t('relation.stats.legend_mean')}: ${stats.mean}</span>
    </div>`;
    
    let violinCheckbox = '';
    if (violinPath) {
      violinCheckbox = `<div class="violin-toggle-row">
        <label class="violin-toggle-label"><input type="checkbox" checked data-violin-toggle="${uid}" class="violin-checkbox" data-testid="checkbox-violin-toggle"/>${t('relation.stats.violin_plot')}</label>
        <span class="info-badge violin-info-badge" data-info-text="${t('relation.stats.violin_info')}" title="Click for info">i</span>
      </div>`;
    }
    
    let downloadBtns = `<div class="boxplot-download-row">
      <button class="btn btn-sm btn-outline boxplot-download-btn" data-format="png" data-uid="${uid}" data-testid="btn-download-png">${t('relation.stats.download_png')}</button>
    </div>`;
    
    return `<div class="boxplot-container" data-boxplot-uid="${uid}">${violinCheckbox}${svg}${legend}${downloadBtns}</div>`;
  }
