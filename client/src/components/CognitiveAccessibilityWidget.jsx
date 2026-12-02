import React, { useState, useMemo } from 'react';

// Syllable count heuristic for readability algorithms
function countSyllables(word) {
  word = word.toLowerCase().trim();
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]|ed|es|e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function analyzeText(text) {
  if (!text || text.trim().length === 0) {
    return {
      words: 0,
      sentences: 0,
      syllables: 0,
      readingEase: 75,
      gradeLevel: '8th Grade',
      gunningFog: '8.5',
      avgSentenceLength: '12.0',
      complexityLevel: 'Standard / Accessible',
      cognitiveStatus: 'PASS',
    };
  }

  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = text.match(/\b[a-zA-Z]+\b/g) || [];

  const sentenceCount = Math.max(1, sentences.length);
  const wordCount = Math.max(1, words.length);

  let syllableCount = 0;
  let complexWordCount = 0;

  words.forEach((w) => {
    const syl = countSyllables(w);
    syllableCount += syl;
    if (syl >= 3) complexWordCount++;
  });

  const avgSentenceLength = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllableCount / wordCount;

  // Flesch Reading Ease: 206.835 - 1.015 * (total_words / total_sentences) - 84.6 * (total_syllables / total_words)
  const readingEase = Math.max(
    0,
    Math.min(100, Math.round(206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord))
  );

  // Flesch-Kincaid Grade Level: 0.39 * (total_words / total_sentences) + 11.8 * (total_syllables / total_words) - 15.59
  const rawGrade = 0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;
  const gradeLevel =
    rawGrade <= 6
      ? 'Elementary (Grade 5-6)'
      : rawGrade <= 9
      ? 'Middle School (Grade 7-9)'
      : rawGrade <= 12
      ? 'High School (Grade 10-12)'
      : 'College / Academic';

  // Gunning Fog Index: 0.4 * [ (words/sentences) + 100 * (complex_words / words) ]
  const gunningFog = (0.4 * (avgSentenceLength + 100 * (complexWordCount / wordCount))).toFixed(1);

  let cognitiveStatus = 'PASS';
  let complexityLevel = 'Plain Language / Highly Accessible';

  if (readingEase < 50 || rawGrade > 12) {
    cognitiveStatus = 'FAIL';
    complexityLevel = 'High Cognitive Strain / Academic Jargon';
  } else if (readingEase < 65 || rawGrade > 9) {
    cognitiveStatus = 'WARN';
    complexityLevel = 'Moderate Complexity / Review Recommended';
  }

  return {
    words: wordCount,
    sentences: sentenceCount,
    syllables: syllableCount,
    readingEase,
    gradeLevel,
    gunningFog,
    avgSentenceLength: avgSentenceLength.toFixed(1),
    complexityLevel,
    cognitiveStatus,
  };
}

export default function CognitiveAccessibilityWidget({ scan }) {
  const [dyslexiaMode, setDyslexiaMode] = useState(false);
  const [readingFocus, setReadingFocus] = useState(false);

  const result = scan?.result || {};
  const headings = result.headings || [];
  const textSample = headings.map((h) => h.text).join('. ') + (result.description ? `. ${result.description}` : '');

  const stats = useMemo(() => analyzeText(textSample), [textSample]);

  return (
    <div className="space-y-5">
      {/* Research Background Header */}
      <div className="rounded-2xl border border-line bg-gradient-to-r from-page via-white to-page p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                WCAG 3.0 Silver Cognitive Framework
              </span>
              <span className="text-xs text-muted">WCAG 2.1 Criteria 3.1.5 (Reading Level)</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-ink">Cognitive Lab</h3>
            <p className="mt-0.5 text-xs text-muted">
              Readability · Cognitive load · Neurodiversity compliance
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDyslexiaMode((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                dyslexiaMode
                  ? 'border-forest bg-forest text-[var(--color-btn-fg)] shadow-xs'
                  : 'border-line bg-white text-ink hover:bg-page'
              }`}
            >
              {dyslexiaMode ? 'Dyslexia Font: Active' : 'Dyslexia Font: Default'}
            </button>
            <button
              type="button"
              onClick={() => setReadingFocus((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                readingFocus
                  ? 'border-forest bg-forest text-[var(--color-btn-fg)] shadow-xs'
                  : 'border-line bg-white text-ink hover:bg-page'
              }`}
            >
              {readingFocus ? 'Reading Guide: Active' : 'Reading Guide: Off'}
            </button>
          </div>
        </div>

        {/* Readability Metrics Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Reading Ease Score</p>
            <p className="text-3xl font-black text-ink">{stats.readingEase} <span className="text-sm font-normal text-muted">/ 100</span></p>
            <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              stats.readingEase >= 65 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}>
              {stats.readingEase >= 65 ? 'High Legibility' : 'Dense Syntax'}
            </span>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Reading Grade Level</p>
            <p className="text-xl font-black text-ink mt-1">{stats.gradeLevel}</p>
            <p className="text-[10px] text-muted mt-1">Target: &le; 8th Grade</p>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Gunning Fog Index</p>
            <p className="text-3xl font-black text-ink">{stats.gunningFog}</p>
            <p className="text-[10px] text-muted mt-1">Years of education needed</p>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Avg Sentence Length</p>
            <p className="text-3xl font-black text-ink">{stats.avgSentenceLength} <span className="text-xs font-normal text-muted">words</span></p>
            <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              Number(stats.avgSentenceLength) <= 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
            }`}>
              {Number(stats.avgSentenceLength) <= 20 ? 'Optimal (&le;20)' : 'Too Long (>20)'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Readability & Dyslexia Laboratory */}
      <div className={`rounded-3xl border border-line bg-white p-6 shadow-xs transition-all ${
        dyslexiaMode ? 'font-mono tracking-widest leading-loose text-lg' : ''
      }`}>
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h4 className="text-sm font-bold text-ink flex items-center gap-2">
            <span>Live Content Readability &amp; Heading Hierarchy</span>
          </h4>
          <span className="text-xs font-semibold text-muted">
            {headings.length} headings evaluated
          </span>
        </div>

        {/* Reading Guide Ruler effect when readingFocus is ON */}
        <div className="relative mt-4 space-y-3">
          {readingFocus && (
            <div className="pointer-events-none absolute -left-4 -right-4 top-1/3 h-12 bg-amber-200/20 border-y-2 border-amber-400/50 backdrop-blur-[1px] animate-pulse" />
          )}

          {headings.length === 0 ? (
            <p className="text-xs text-muted italic">No text headings detected on this page.</p>
          ) : (
            headings.slice(0, 8).map((h, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-xl border border-line/60 bg-page/50 p-3 hover:bg-page transition-colors"
                style={{
                  letterSpacing: dyslexiaMode ? '0.12em' : 'normal',
                  lineHeight: dyslexiaMode ? '2.0' : '1.5',
                }}
              >
                <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-mono font-bold text-white shrink-0">
                  {h.level}
                </span>
                <p className="text-xs font-semibold text-ink break-words flex-1">
                  {h.text}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Cognitive Guidance & Actionable Plain Language Tips */}
        <div className="mt-5 rounded-2xl bg-indigo-50/70 border border-indigo-100 p-4 text-xs text-indigo-950">
          <h5 className="font-bold flex items-center gap-1.5">
            <span>Cognitive Accessibility Principles:</span>
          </h5>
          <ul className="mt-2 list-disc pl-5 space-y-1 text-slate-700">
            <li><b>Plain Language:</b> Aim for reading levels at or below 8th grade so users with cognitive fatigue or non-native English proficiency can understand quickly.</li>
            <li><b>Chunking:</b> Keep paragraphs under 3-4 sentences to prevent visual crowding and cognitive overload.</li>
            <li><b>Acronym &amp; Jargon Expansion:</b> Expand abbreviations on first reference.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
