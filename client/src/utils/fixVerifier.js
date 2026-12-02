import axe from 'axe-core';

const SANDBOX_CHECK_RULES = [
  'color-contrast',
  'image-alt',
  'input-image-alt',
  'button-name',
  'link-name',
  'label',
  'select-name',
  'heading-order',
  'nested-interactive',
  'tabindex',
  'aria-valid-attr',
  'aria-allowed-role',
  'aria-required-attr',
  'duplicate-id-active',
  'duplicate-id-aria',
  'link-in-text-block',
];

const DOCUMENT_RULES = new Set([
  'html-has-lang',
  'html-lang-valid',
  'document-title',
  'landmark-one-main',
  'region',
  'page-has-heading-one',
  'bypass',
]);

// Serialize axe.run() calls so simultaneous verifier badges never collide with "Axe is already running".
let axeQueue = Promise.resolve();
function runSerialized(fn) {
  const next = axeQueue.then(fn, fn);
  axeQueue = next.catch(() => {});
  return next;
}

/**
 * Strip unsafe script execution vectors before rendering user/AI HTML into the sandbox preview.
 */
export function sanitizeSnippet(raw) {
  return String(raw || '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1=$2#$2');
}

function validateDocumentRule(rawHtml, ruleId) {
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const hasAnyTag = /<[a-zA-Z][^>]*>/.test(rawHtml);
  if (!hasAnyTag) {
    return {
      verified: false,
      status: 'INVALID_HTML',
      message: 'Please enter valid HTML markup to verify this fix.',
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'html-has-lang' || ruleId === 'html-lang-valid') {
    const htmlMatch = rawHtml.match(/<html\b([^>]*)>/i);
    const langMatch = htmlMatch?.[1]?.match(/\blang\s*=\s*["']([^"']*)["']/i);
    const lang = (langMatch?.[1] || '').trim();
    if (!htmlMatch || !lang) {
      return {
        verified: false,
        status: 'FAILED',
        message: 'Fix failed validation: <html> element must have a non-empty lang attribute (e.g. <html lang="en"> or <html lang="bn">).',
        violations: [{ id: ruleId, help: '<html> element must have a valid lang attribute' }],
        checksRun: [ruleId],
      };
    }
    if (ruleId === 'html-lang-valid' && !/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(lang)) {
      return {
        verified: false,
        status: 'FAILED',
        message: `Fix failed validation: lang="${lang}" is not a valid BCP-47 language subtag.`,
        violations: [{ id: ruleId, help: '<html> lang attribute must be valid BCP-47' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: `Passed "${ruleId}": valid language attribute lang="${lang}" declared on <html>.`,
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'document-title') {
    const title = (doc.querySelector('title')?.textContent || '').trim();
    if (!title) {
      return {
        verified: false,
        status: 'FAILED',
        message: 'Fix failed validation: Document must include a non-empty <title> element inside <head>.',
        violations: [{ id: ruleId, help: 'Document must contain a non-empty <title>' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: `Passed "document-title": found descriptive title "${title}".`,
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'landmark-one-main') {
    const mains = doc.querySelectorAll('main, [role="main"]');
    if (mains.length === 0) {
      return {
        verified: false,
        status: 'FAILED',
        message: 'Fix failed validation: Document does not have a <main> landmark (or role="main").',
        violations: [{ id: ruleId, help: 'Document should have one main landmark' }],
        checksRun: [ruleId],
      };
    }
    if (mains.length > 1) {
      return {
        verified: false,
        status: 'FAILED',
        message: `Fix failed validation: Found ${mains.length} <main> landmarks; document should only have one primary main landmark.`,
        violations: [{ id: ruleId, help: 'Document should not have multiple main landmarks' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: 'Passed "landmark-one-main": exactly one <main> landmark found.',
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'page-has-heading-one') {
    const h1 = doc.querySelector('h1, [role="heading"][aria-level="1"]');
    if (!h1 || !h1.textContent.trim()) {
      return {
        verified: false,
        status: 'FAILED',
        message: 'Fix failed validation: Page should contain a non-empty level-one heading (<h1>).',
        violations: [{ id: ruleId, help: 'Page should contain a level-one heading' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: 'Passed "page-has-heading-one": non-empty <h1> heading present.',
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'region') {
    const bodyChildren = [...(doc.body?.children || [])].filter(
      (el) => !['SCRIPT', 'STYLE', 'LINK', 'META'].includes(el.tagName)
    );
    if (bodyChildren.length === 0) {
      return {
        verified: false,
        status: 'INAPPLICABLE',
        message: 'Include content elements inside a landmark (<main>, <header>, <nav>, <footer>, or <section aria-label="...">) to verify "region".',
        violations: [],
        checksRun: [ruleId],
      };
    }
    const landmarkTags = new Set(['MAIN', 'HEADER', 'NAV', 'FOOTER', 'ASIDE']);
    const landmarkRoles = new Set(['main', 'banner', 'navigation', 'contentinfo', 'complementary', 'region', 'search', 'form']);
    const uncontained = bodyChildren.filter((el) => {
      if (landmarkTags.has(el.tagName)) return false;
      const role = (el.getAttribute('role') || '').toLowerCase();
      if (landmarkRoles.has(role)) return false;
      if (el.tagName === 'SECTION' && (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'))) {
        return false;
      }
      return true;
    });
    if (uncontained.length > 0) {
      return {
        verified: false,
        status: 'FAILED',
        message: `Fix failed validation: <${uncontained[0].tagName.toLowerCase()}> content is outside a semantic landmark. Wrap it in <main>, <nav>, <header>, <footer>, or a labelled <section>.`,
        violations: [{ id: ruleId, help: 'All page content should be contained by landmarks' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: 'Passed "region": all snippet content is contained within accessible landmarks.',
      violations: [],
      checksRun: [ruleId],
    };
  }

  if (ruleId === 'bypass') {
    const hasSkip = !!doc.querySelector('a[href^="#"]');
    const hasLandmarkOrHeading = !!doc.querySelector('main, [role="main"], h1');
    if (!hasSkip && !hasLandmarkOrHeading) {
      return {
        verified: false,
        status: 'FAILED',
        message: 'Fix failed validation: Provide a skip link (<a href="#main">) or semantic <main> landmark / <h1> heading.',
        violations: [{ id: ruleId, help: 'Page must have means to bypass repeated blocks' }],
        checksRun: [ruleId],
      };
    }
    return {
      verified: true,
      status: 'VERIFIED',
      message: 'Passed "bypass": skip navigation link or main landmark detected.',
      violations: [],
      checksRun: [ruleId],
    };
  }

  return null;
}

/**
 * Evaluate whether an HTML/CSS snippet resolves `ruleId` without introducing new violations.
 * Supports rendering into a live ShadowDOM container (`hostElement`) so CSS styles and color-contrast
 * evaluate authentically without leaking into the parent document.
 */
export async function verifyFixWithAxe(codeSnippet, ruleId, options = {}) {
  const { hostElement = null } = options;

  if (!codeSnippet || typeof codeSnippet !== 'string' || !codeSnippet.trim()) {
    return {
      verified: false,
      status: 'ERROR',
      message: 'Code snippet is empty. Enter HTML markup to verify.',
      violations: [],
      checksRun: [],
    };
  }

  const sanitized = sanitizeSnippet(codeSnippet).trim();

  // Basic markup presence check
  const parsedCheck = new DOMParser().parseFromString(sanitized, 'text/html');
  const renderedElements = [...(parsedCheck.body?.querySelectorAll('*') || [])].filter(
    (el) => el.tagName !== 'STYLE'
  );
  const isHtmlDocRule = ruleId && DOCUMENT_RULES.has(ruleId);

  if (isHtmlDocRule) {
    const docResult = validateDocumentRule(sanitized, ruleId);
    // Also render preview inside hostElement if provided so user sees what they typed
    if (hostElement) {
      const shadow = hostElement.shadowRoot || hostElement.attachShadow({ mode: 'open' });
      shadow.innerHTML = `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#143528;background:#ffffff;padding:8px;">${sanitized}</div>`;
    }
    if (docResult) return docResult;
  }

  if (renderedElements.length === 0) {
    if (hostElement?.shadowRoot) hostElement.shadowRoot.innerHTML = '';
    return {
      verified: false,
      status: 'INVALID_HTML',
      message: 'No HTML elements found. Wrap text in HTML tags (e.g. <button>, <img>, <p>) to test accessibility rules.',
      violations: [],
      checksRun: [],
    };
  }

  return runSerialized(async () => {
    let tempHost = null;
    const host = hostElement || (() => {
      tempHost = document.createElement('div');
      tempHost.setAttribute('data-accessflow-sandbox', 'true');
      tempHost.style.position = 'fixed';
      tempHost.style.bottom = '0';
      tempHost.style.right = '0';
      tempHost.style.width = '720px';
      tempHost.style.background = '#ffffff';
      tempHost.style.color = '#143528';
      tempHost.style.opacity = '1';
      tempHost.style.pointerEvents = 'none';
      // Keep below viewport clip? Wait: fixed bottom-0 right-0 with zIndex -1 causes incomplete; temporary off-visual is needed only when no preview container exists.
      tempHost.style.left = '0';
      tempHost.style.top = '0';
      tempHost.style.zIndex = '-1';
      document.body.appendChild(tempHost);
      return tempHost;
    })();

    const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.5;color:#143528;background:#ffffff;padding:12px;">${sanitized}</div>`;

    try {
      const rulesToRun = ruleId
        ? [...new Set([ruleId, ...SANDBOX_CHECK_RULES])]
        : SANDBOX_CHECK_RULES;

      const results = await axe.run(host, {
        runOnly: { type: 'rule', values: rulesToRun },
      });

      const violations = results.violations || [];
      const passes = results.passes || [];
      const inapplicable = results.inapplicable || [];
      const incomplete = results.incomplete || [];

      if (ruleId) {
        const targetViolation = violations.find((v) => v.id === ruleId);
        if (targetViolation) {
          const failureSummary =
            targetViolation.nodes?.[0]?.failureSummary ||
            targetViolation.help ||
            `Violates ${ruleId}`;
          return {
            verified: false,
            status: 'FAILED',
            message: `Rule "${ruleId}" failed: ${failureSummary}`,
            violations,
            checksRun: rulesToRun,
          };
        }

        const otherViolations = violations.filter((v) => v.id !== ruleId);
        if (otherViolations.length > 0) {
          const firstOther = otherViolations[0];
          const detail = firstOther.nodes?.[0]?.failureSummary || firstOther.help;
          return {
            verified: false,
            status: 'FAILED',
            message: `Introduced another violation (${firstOther.id}): ${detail}`,
            violations,
            checksRun: rulesToRun,
          };
        }

        const targetPassed = passes.some((p) => p.id === ruleId);
        const targetInapplicable = inapplicable.some((r) => r.id === ruleId);
        const targetIncomplete = incomplete.some((r) => r.id === ruleId);

        if (!targetPassed) {
          if (targetIncomplete) {
            return {
              verified: false,
              status: 'NEEDS_REVIEW',
              message: `Rule "${ruleId}" could not be automatically decided for this snippet; verify contrast/context explicitly.`,
              violations: [],
              checksRun: rulesToRun,
            };
          }
          return {
            verified: false,
            status: 'INAPPLICABLE',
            message: `No visible element in this snippet tests "${ruleId}". Include the relevant element (for example <img>, <button>, <a>, <input>, or visible text) to verify.`,
            violations: [],
            checksRun: rulesToRun,
          };
        }
      } else if (violations.length > 0) {
        const first = violations[0];
        return {
          verified: false,
          status: 'FAILED',
          message: `Failed (${first.id}): ${first.nodes?.[0]?.failureSummary || first.help}`,
          violations,
          checksRun: rulesToRun,
        };
      } else if (passes.length === 0) {
        return {
          verified: false,
          status: 'INAPPLICABLE',
          message: 'No applicable accessibility checks matched the elements in this snippet.',
          violations: [],
          checksRun: rulesToRun,
        };
      }

      return {
        verified: true,
        status: 'VERIFIED',
        message: `Passed axe-core verification for "${ruleId || 'all checked rules'}" (${passes.length} rule check${passes.length === 1 ? '' : 's'} passed, 0 violations).`,
        violations: [],
        checksRun: rulesToRun,
      };
    } catch (err) {
      return {
        verified: false,
        status: 'ERROR',
        message: `Axe validation error: ${err.message}`,
        violations: [],
        checksRun: [],
      };
    } finally {
      if (tempHost?.parentNode) {
        tempHost.parentNode.removeChild(tempHost);
      }
    }
  });
}
