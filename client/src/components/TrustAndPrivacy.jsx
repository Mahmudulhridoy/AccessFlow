import { useState } from 'react';
import AppLayout from './AppLayout';
import { copyText } from '../utils/clipboard';
import { card } from '../utils/ui';

const NO_AI_KEY = 'accessflow_no_ai_mode';

export default function TrustAndPrivacy() {
  const [noAiMode, setNoAiMode] = useState(() => localStorage.getItem(NO_AI_KEY) === 'true');
  const [copiedDocker, setCopiedDocker] = useState(false);

  const toggleNoAiMode = () => {
    const next = !noAiMode;
    setNoAiMode(next);
    localStorage.setItem(NO_AI_KEY, String(next));
  };

  const dockerComposeSnippet = `name: accessflow-enterprise
services:
  db:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: \${DB_PASS}
      MYSQL_DATABASE: accessflow_v2
    volumes:
      - accessflow_data:/var/lib/mysql
  ml-service:
    build: ./ml-service
    environment:
      ML_SERVICE_API_KEY: \${ML_API_KEY}
  api:
    build: ./server
    environment:
      DATABASE_URL: mysql://root:\${DB_PASS}@db:3306/accessflow_v2
      LLM_ENABLED: "${noAiMode ? 'false' : 'true'}"
    ports:
      - "4000:4000"
volumes:
  accessflow_data:`;

  const copyDocker = async () => {
    const ok = await copyText(dockerComposeSnippet);
    if (ok) {
      setCopiedDocker(true);
      setTimeout(() => setCopiedDocker(false), 2000);
    }
  };

  return (
    <AppLayout title="Trust, Privacy & Enterprise Readiness">
      <div className="space-y-6">
        <div>
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
            Enterprise Trust &amp; Governance
          </span>
          <h1 className="mt-2 text-[22px] font-bold text-ink">
            Security, Data Privacy, Honest Limits &amp; Deployment
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Built for risk reduction, strict data control, and transparent automated accessibility governance.
          </p>
        </div>

        {/* 1. No-AI Mode & Data Privacy Controls */}
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">Data Privacy &amp; &ldquo;No AI Mode&rdquo;</h2>
              <p className="mt-1 text-xs text-muted">
                Strict control over whether isolated HTML snippets are shared with external LLM providers (Google Gemini).
              </p>
            </div>
            <button
              type="button"
              onClick={toggleNoAiMode}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                noAiMode
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'border border-line bg-page text-ink hover:bg-white'
              }`}
            >
              {noAiMode ? 'No-AI Mode: ACTIVE (Zero External LLM)' : 'Enable No-AI Mode (Local Only)'}
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-page text-[11px] font-bold uppercase text-muted border-b border-line">
                <tr>
                  <th className="p-3">Data Category</th>
                  <th className="p-3">Stored Locally (MySQL)</th>
                  <th className="p-3">Sent to Gemini LLM</th>
                  <th className="p-3">Retention Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="p-3 font-bold text-ink">Target URL &amp; Scan Metadata</td>
                  <td className="p-3 text-emerald-700 font-semibold">Yes (Encrypted at rest)</td>
                  <td className="p-3 text-muted">Never</td>
                  <td className="p-3 text-muted">Until project deleted</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-ink">User Credentials / Cookies / PII</td>
                  <td className="p-3 text-muted">Never captured</td>
                  <td className="p-3 text-muted">Never</td>
                  <td className="p-3 text-muted">0 days (Not stored)</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-ink">Violating Rule ID &amp; Element Snippet</td>
                  <td className="p-3 text-emerald-700 font-semibold">Yes</td>
                  <td className="p-3 text-ink font-medium">
                    {noAiMode ? 'Disabled (No-AI Mode)' : 'Sanitized single-node snippet only'}
                  </td>
                  <td className="p-3 text-muted">90 days / User controlled</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Domain Ownership & Self-Hosting */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={card}>
            <h2 className="text-base font-bold text-ink">Scan Authorization &amp; SSRF Guard</h2>
            <p className="mt-1 text-xs text-muted leading-relaxed">
              Every scan requires explicit authorization confirmation and passes strict SSRF protection blocking private IP ranges (`127.0.0.1`, `10.0.0.0/8`, `169.254.169.254`). Enterprise workspaces support DNS TXT verification tokens:
            </p>
            <div className="mt-3 rounded-xl bg-page p-3 font-mono text-xs text-ink border border-line">
              accessflow-verify=af_domain_token_8492a1c0
            </div>
            <p className="mt-3 text-xs text-muted">
              Role-Based Access Control (Admin, SQA Engineer, User) ensures full auditability of who triggered each scan.
            </p>
          </section>

          <section className={card}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">Self-Hosted Deployment (Docker Compose)</h2>
              <button
                type="button"
                onClick={copyDocker}
                className="rounded-lg border border-line bg-page px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-white"
              >
                {copiedDocker ? '✓ Copied' : 'Copy YAML'}
              </button>
            </div>
            <p className="mt-1 text-xs text-muted">
              Run the entire stack (React, Express API, MySQL, and Python ML Service) inside your private VPC.
            </p>
            <pre
              tabIndex={0}
              aria-label="Docker Compose configuration"
              className="mt-3 max-h-48 overflow-x-auto rounded-xl bg-[var(--color-panel-dark)] p-3 font-mono text-[11px] text-[var(--color-panel-dark-fg)]"
            >
              <code>{dockerComposeSnippet}</code>
            </pre>
          </section>
        </div>

        {/* 3. Honest Limits & WCAG Coverage */}
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-base font-bold text-amber-950">Honest Limits &amp; Testing Scope</h2>
          <p className="mt-1 text-xs text-amber-900 leading-relaxed">
            Automated accessibility engines (axe-core) reliably detect <b>30% to 57%</b> of technical WCAG 2.1 Level AA issues. They cannot autonomously verify whether alt-text is contextually meaningful, whether a multi-step checkout flow is usable by a blind screen-reader user, or replace human judgment. AccessFlow pairs automated detection + verified AI fixes with Focus Flow keyboard audits and manual QA Defect Tracking to bridge this gap honestly.
          </p>
        </section>

        {/* 4. Product Packaging & Benchmark Case Study */}
        <section className={card}>
          <h2 className="text-base font-bold text-ink">Packaging Tiers &amp; Empirical Benchmark</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-page p-4">
              <p className="text-xs font-bold uppercase text-muted">Open-Source Core</p>
              <p className="mt-1 text-lg font-black text-ink">Free</p>
              <p className="mt-2 text-xs text-muted">Axe-core scans, ML priority classifier, Remediation Sandbox, and local Defect Tracker.</p>
            </div>
            <div className="rounded-xl border border-brand/40 bg-brand/5 p-4">
              <p className="text-xs font-bold uppercase text-brand">Team SQA</p>
              <p className="mt-1 text-lg font-black text-ink">CI/CD &amp; Jira</p>
              <p className="mt-2 text-xs text-muted">GitHub/GitLab PR gating, Jira/GitHub Issue exports, scheduled weekly monitoring, and VPAT ACR drafts.</p>
            </div>
            <div className="rounded-xl border border-line bg-page p-4">
              <p className="text-xs font-bold uppercase text-muted">Enterprise Self-Hosted</p>
              <p className="mt-1 text-lg font-black text-ink">On-Premise</p>
              <p className="mt-2 text-xs text-muted">Docker Compose VPC deployment, No-AI Mode, SSO integration, and custom domain authorization.</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">
            <b>Empirical Case Study:</b> Evaluated across 64 real Bangladeshi domains (Universities, Government portals, Banks, Telecoms) — establishing baseline compliance metrics and measuring verified AI fix rates.
          </p>
        </section>
      </div>
    </AppLayout>
  );
}
