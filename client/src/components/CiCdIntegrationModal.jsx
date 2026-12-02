import { useEffect, useState } from 'react';
import { copyText, downloadTextFile } from '../utils/clipboard';

export default function CiCdIntegrationModal({ scan, onClose }) {
  const [tab, setTab] = useState('github');
  const [copied, setCopied] = useState(false);

  const targetUrl = scan?.scannedUrl || 'https://example.com';

  const githubActionCode = `name: AccessFlow Automated Accessibility Audit

on:
  push:
    branches: [ main, dev ]
  pull_request:
    branches: [ main ]

jobs:
  accessibility-scan:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Trigger AccessFlow Scan via API
        run: |
          RESPONSE=$(curl -s -X POST "http://localhost:4000/api/scans" \\
            -H "Authorization: Bearer \${{ secrets.ACCESSFLOW_API_TOKEN }}" \\
            -H "Content-Type: application/json" \\
            -d '{"projectId": ${scan?.projectId || 1}, "permissionConfirmed": true}')
          
          SCAN_ID=$(echo $RESPONSE | jq -r '.scan.id')
          echo "AccessFlow Scan #$SCAN_ID started for ${targetUrl}"
`;

  const playwrightScript = `import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Accessibility regression check on ${targetUrl}', async ({ page }) => {
  await page.goto('${targetUrl}');
  
  // Run axe-core accessibility audit
  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  // Fail CI build if critical/serious violations are detected
  const criticalViolations = accessibilityScanResults.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  );
  
  expect(criticalViolations).toHaveLength(0);
});
`;

  const gitlabCiCode = `stages:
  - accessibility_gate

accessflow_audit:
  stage: accessibility_gate
  image: curlimages/curl:latest
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script:
    - |
      RESPONSE=$(curl -s -X POST "http://localhost:4000/api/scans" \\
        -H "Authorization: Bearer $ACCESSFLOW_API_TOKEN" \\
        -H "Content-Type: application/json" \\
        -d '{"projectId": ${scan?.projectId || 1}, "permissionConfirmed": true}')
      echo "Triggered AccessFlow Audit for ${targetUrl}: $RESPONSE"
  allow_failure: false
`;

  const curlCode = `curl -X POST "http://localhost:4000/api/scans" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "projectId": ${scan?.projectId || 1},
    "permissionConfirmed": true
  }'
`;

  const currentSnippet =
    tab === 'github'
      ? githubActionCode
      : tab === 'gitlab'
        ? gitlabCiCode
        : tab === 'playwright'
          ? playwrightScript
          : curlCode;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    const ok = await copyText(currentSnippet);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const filenames = {
      github: 'accessflow-audit.yml',
      gitlab: '.gitlab-ci-accessflow.yml',
      playwright: 'accessibility.spec.js',
      curl: 'trigger-accessflow-scan.sh',
    };
    downloadTextFile(filenames[tab] || 'accessflow-ci.txt', currentSnippet);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cicd-modal-title"
        className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line p-6">
          <div>
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
              DevOps &amp; CI/CD
            </span>
            <h3 id="cicd-modal-title" className="mt-1 text-xl font-bold text-ink">CI/CD Pipeline &amp; CLI Integration</h3>
            <p className="mt-0.5 text-xs text-muted">
              Integrate automated accessibility gating into your deployment workflows.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CI/CD integration dialog"
            className="rounded-xl bg-page px-3 py-1.5 text-xs font-bold text-ink hover:bg-slate-200"
          >
            Close
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="CI/CD snippet formats">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'github'}
                onClick={() => setTab('github')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  tab === 'github' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'text-ink hover:bg-page'
                }`}
              >
                GitHub Actions YAML
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'gitlab'}
                onClick={() => setTab('gitlab')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  tab === 'gitlab' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'text-ink hover:bg-page'
                }`}
              >
                GitLab CI/CD
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'playwright'}
                onClick={() => setTab('playwright')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  tab === 'playwright' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'text-ink hover:bg-page'
                }`}
              >
                Playwright Test Script
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'curl'}
                onClick={() => setTab('curl')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  tab === 'curl' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'text-ink hover:bg-page'
                }`}
              >
                cURL CLI Command
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-line bg-page px-3 py-1.5 text-xs font-bold text-ink hover:bg-white transition-colors"
              >
                {copied ? '✓ Copied to clipboard!' : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid transition-colors"
              >
                Download
              </button>
            </div>
          </div>

          <pre tabIndex={0} aria-label="CI/CD integration snippet" className="mt-4 max-h-[360px] overflow-x-auto rounded-2xl bg-navy p-4 font-mono text-xs text-slate-100 shadow-inner">
            <code>{currentSnippet}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
