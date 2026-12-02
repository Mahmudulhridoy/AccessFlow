import { useState } from 'react';

function getAccessibleAnnouncement(node, finding) {
  if (!node) return 'Unknown element';
  const tag = (node.tag || '').toLowerCase();
  const roleMap = {
    a: 'link',
    button: 'button',
    img: 'image',
    input: 'text box',
    select: 'combo box',
    textarea: 'text area',
    h1: 'heading level 1',
    h2: 'heading level 2',
    h3: 'heading level 3',
  };
  const role = node.role || roleMap[tag] || (tag || 'element');
  const snippet = node.htmlSnippet || '';

  const altMatch = snippet.match(/alt=["']([^"']*)["']/i);
  const ariaLabelMatch = snippet.match(/aria-label=["']([^"']*)["']/i);
  const titleMatch = snippet.match(/title=["']([^"']*)["']/i);
  const placeholderMatch = snippet.match(/placeholder=["']([^"']*)["']/i);
  const textMatch = snippet.replace(/<[^>]*>/g, '').trim();

  const name =
    ariaLabelMatch?.[1] ||
    altMatch?.[1] ||
    titleMatch?.[1] ||
    placeholderMatch?.[1] ||
    textMatch ||
    '';

  if (!name) {
    if (tag === 'img') return 'Unlabeled image. Graphic (missing alt).';
    if (tag === 'a' || role === 'link') return 'Unlabeled link. Clickable.';
    if (tag === 'button' || role === 'button') return 'Unlabeled button.';
    if (tag === 'input' || tag === 'select' || tag === 'textarea') {
      return `Blank ${role}, no accessible label.`;
    }
    return `Unlabeled ${role} (${finding?.ruleId || 'a11y check'}).`;
  }

  return `${name}, ${role}.`;
}

export default function ScreenReaderWidget({ node, finding }) {
  const [playing, setPlaying] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const announcement = getAccessibleAnnouncement(node, finding);

  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      setUnsupported(true);
      setTimeout(() => setUnsupported(false), 3000);
      return;
    }
    if (playing) {
      window.speechSynthesis.cancel();
      setPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(announcement);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => setPlaying(true);
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2 text-white shadow-xs">
      <div className="flex items-center gap-2 overflow-hidden">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
            Screen Reader Announcement
          </p>
          <p className="truncate font-mono text-xs font-semibold text-emerald-300">
            &ldquo;{announcement}&rdquo;
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleSpeak}
        className={`ml-2 shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
          playing ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-300' : 'bg-white/15 text-white hover:bg-white/25'
        }`}
      >
        {unsupported ? 'TTS Unavailable' : playing ? 'Stop Audio' : 'Play Audio'}
      </button>
    </div>
  );
}
