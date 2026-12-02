import { jsPDF } from 'jspdf';
import { IMPACT_LABELS, PRIORITY_LABELS, priorityInfo } from './findings';

export function downloadScanPdf(scan, reportData) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const writeWrapped = (text, { size = 10, bold = false, color = [20, 53, 40], gap = 4 } = {}) => {
    if (!text) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), maxWidth);
    const lineHeight = size * 1.38;
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, margin, y);
      y += lineHeight;
    }
    y += gap;
  };

  // Header Banner
  doc.setFillColor(20, 53, 40);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(250, 246, 236);
  doc.text('AccessFlow Accessibility & QA Report', margin, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Scan #${scan.id}  |  Generated ${new Date().toLocaleDateString()}  |  axe-core ${reportData.scan?.axeVersion || scan.axeVersion || 'N/A'}`,
    margin,
    62
  );

  y = 112;
  writeWrapped(`Target URL: ${scan.scannedUrl}`, { size: 11, bold: true });
  if (scan.finalUrl && scan.finalUrl !== scan.scannedUrl) {
    writeWrapped(`Final URL: ${scan.finalUrl}`, { size: 9, color: [75, 103, 89] });
  }
  writeWrapped(
    `Total Detected Issues: ${reportData.summary?.total ?? 0}   |   High: ${reportData.summary?.byPriority?.HIGH ?? 0}   |   Medium: ${reportData.summary?.byPriority?.MEDIUM ?? 0}   |   Low: ${reportData.summary?.byPriority?.LOW ?? 0}`,
    { size: 10, bold: true, color: [20, 53, 40], gap: 8 }
  );

  writeWrapped(
    reportData.disclaimer ||
      'Automated checks cover a selected rule set only and do not prove full WCAG compliance.',
    { size: 8.5, color: [75, 103, 89], gap: 14 }
  );

  const findings = reportData.findings || [];
  if (findings.length === 0) {
    writeWrapped('No accessibility rule violations were detected in this scan.', { size: 11, bold: true });
  }

  findings.forEach((f, idx) => {
    ensureSpace(95);
    doc.setDrawColor(213, 221, 213);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;

    const pInfo = priorityInfo(f.prediction);
    const pText = pInfo.source === 'NONE' ? 'Not prioritised' : `${pInfo.label} (${pInfo.source === 'ML' ? 'ML' : 'Estimated'})`;
    const impactText = IMPACT_LABELS[f.axeImpact] || f.axeImpact || 'Unknown';
    const wcagList = (f.wcag || []).map((w) => `${w.criterion}${w.level ? ` (${w.level})` : ''}`).join(', ') || 'Best practice';

    writeWrapped(`${idx + 1}. ${f.help || f.description || f.ruleId}`, { size: 11.5, bold: true, gap: 2 });
    writeWrapped(
      `Rule: ${f.ruleId}   |   ML Priority: ${pText}   |   Impact: ${impactText}   |   WCAG: ${wcagList}   |   Elements: ${f.nodeCount}`,
      { size: 8.8, bold: true, color: [75, 103, 89], gap: 5 }
    );

    if (f.explanation?.explanation) {
      const sourceLabel = f.explanation.source === 'LLM' ? 'AI Explanation' : 'Scanner Description';
      writeWrapped(`${sourceLabel}: ${f.explanation.explanation}`, { size: 9.5, gap: 3 });
    } else if (f.description) {
      writeWrapped(`Description: ${f.description}`, { size: 9.5, gap: 3 });
    }

    if (f.explanation?.userImpact) {
      writeWrapped(`User Impact: ${f.explanation.userImpact}`, { size: 9.5, gap: 3 });
    }

    if (f.explanation?.suggestedFix) {
      writeWrapped(`Fix Suggestion: ${f.explanation.suggestedFix}`, { size: 9.5, bold: true, color: [20, 53, 40], gap: 3 });
    }

    if (f.explanation?.exampleCode) {
      writeWrapped(`Example Fix Code:\n${f.explanation.exampleCode}`, { size: 8.5, color: [55, 75, 65], gap: 5 });
    }

    const selectors = (f.nodes || []).slice(0, 3).map((n) => n.selector).filter(Boolean);
    if (selectors.length > 0) {
      writeWrapped(`Sample Selectors: ${selectors.join('  |  ')}`, { size: 8.5, color: [75, 103, 89], gap: 8 });
    } else {
      y += 4;
    }
  });

  // Footer page numbers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 130, 125);
    doc.text(`AccessFlow Report · Page ${i} of ${pageCount}`, margin, pageHeight - 24);
  }

  doc.save(`accessflow-scan-${scan.id}-report.pdf`);
}
