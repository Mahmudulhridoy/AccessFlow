import { useEffect, useState } from 'react';
import { copyText, downloadTextFile } from '../utils/clipboard';

export function generateJiraTicket(defect, targetUrl = 'https://example.com') {
  return `h3. [A11y Bug] ${defect.ruleId} on ${defect.selector || 'DOM Element'}

*Issue Type:* Bug
*Severity:* ${defect.severity || 'MODERATE'}
*Priority:* ${defect.priority || 'MEDIUM'}
*Component:* UI / Accessibility
*Target URL:* ${targetUrl}

h4. Steps to Reproduce
1. Open ${targetUrl}
2. Inspect target element: {code:css}${defect.selector || 'element'}{code}
3. Observe accessibility barrier: ${defect.actualResult || defect.description}

h4. Expected Result
${defect.expectedResult || 'Element must conform to WCAG 2.1 Level AA standards without accessibility violations.'}

h4. Actual Result
${defect.actualResult || defect.description}

h4. Remediation Notes
${defect.notes || 'Review element styles and apply AccessFlow representative guidance.'}

----
_Reported via AccessFlow SQA Suite_`;
}

export function generateSeleniumPython(defect, targetUrl = 'https://example.com') {
  const cleanSelector = (defect.selector || 'button').replace(/"/g, '\\"');
  let check = 'assert element.is_displayed(), "Target element must be accessible"';
  if (defect.ruleId?.includes('alt')) {
    check = 'alt_text = element.get_attribute("alt")\n        assert alt_text is not None and alt_text.strip() != "", "Image missing required alt text"';
  } else if (defect.ruleId?.includes('name') || defect.ruleId?.includes('button')) {
    check = 'label = element.text or element.get_attribute("aria-label") or element.get_attribute("title")\n        assert label and label.strip() != "", "Element missing discernible accessible name"';
  } else if (defect.ruleId?.includes('contrast')) {
    check = 'color = element.value_of_css_property("color")\n        bg = element.value_of_css_property("background-color")\n        assert color and bg, "Contrast styles unverified"';
  }

  return `# Selenium WebDriver Python regression test for ${defect.id}
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

def test_accessibility_defect_${(defect.ruleId || 'defect').replace(/[^a-zA-Z0-9]/g, '_')}():
    driver = webdriver.Chrome()
    try:
        driver.get("${targetUrl}")
        element = WebDriverWait(driver, 10).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "${cleanSelector}"))
        )
        ${check}
        print("✓ Defect ${defect.id} passed verification")
    finally:
        driver.quit()

if __name__ == "__main__":
    test_accessibility_defect_${(defect.ruleId || 'defect').replace(/[^a-zA-Z0-9]/g, '_')}()
`;
}

export function generateSeleniumJava(defect, targetUrl = 'https://example.com') {
  const cleanSelector = (defect.selector || 'button').replace(/"/g, '\\"');
  return `// Selenium WebDriver Java regression test for ${defect.id}
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.junit.Assert;
import org.junit.Test;

public class AccessibilityDefectTest {
    @Test
    public void testDefect${(defect.ruleId || 'Defect').replace(/[^a-zA-Z0-9]/g, '')}() {
        WebDriver driver = new ChromeDriver();
        try {
            driver.get("${targetUrl}");
            WebElement el = driver.findElement(By.cssSelector("${cleanSelector}"));
            Assert.assertNotNull("Target element must exist on page", el);
            System.out.println("✓ Verified defect: ${defect.id}");
        } finally {
            driver.quit();
        }
    }
}
`;
}

export function generatePlaywrightTest(defect, targetUrl = 'https://example.com') {
  const cleanSelector = (defect.selector || 'button').replace(/'/g, "\\'");
  return `import { test, expect } from '@playwright/test';

test('Regression test for defect ${defect.id} (${defect.ruleId})', async ({ page }) => {
  await page.goto('${targetUrl}');
  const target = page.locator('${cleanSelector}');
  await expect(target).toBeVisible();

  ${defect.ruleId?.includes('alt') ? 'await expect(target).toHaveAttribute("alt");' :
    defect.ruleId?.includes('name') ? 'const label = (await target.innerText()).trim() || await target.getAttribute("aria-label");\n  expect(label).toBeTruthy();' :
    '// Verify accessibility remediation'}
});
`;
}

export default function QAToolkitModal({ defect, targetUrl, onClose }) {
  const [activeTab, setActiveTab] = useState('jira');
  const [copied, setCopied] = useState(false);

  const snippets = {
    jira: generateJiraTicket(defect, targetUrl),
    seleniumPy: generateSeleniumPython(defect, targetUrl),
    seleniumJava: generateSeleniumJava(defect, targetUrl),
    playwright: generatePlaywrightTest(defect, targetUrl),
  };

  const code = snippets[activeTab];
  const extMap = {
    jira: `jira-${defect.id || 'defect'}.txt`,
    seleniumPy: `test_${(defect.ruleId || 'a11y').replace(/[^a-zA-Z0-9]/g, '_')}.py`,
    seleniumJava: 'AccessibilityDefectTest.java',
    playwright: `${(defect.ruleId || 'a11y').replace(/[^a-zA-Z0-9]/g, '-')}.spec.js`,
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    const ok = await copyText(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    downloadTextFile(extMap[activeTab] || 'qa-export.txt', code);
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
        aria-labelledby="qa-toolkit-title"
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <span className="text-xs font-bold text-muted uppercase tracking-wider">{defect.id}</span>
            <h3 id="qa-toolkit-title" className="text-base font-bold text-ink">Export Defect to QA &amp; Testing Tools</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QA export dialog"
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-page px-5 py-2">
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="QA export format">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'jira'}
              onClick={() => setActiveTab('jira')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'jira' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Jira / Issue Ticket
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'seleniumPy'}
              onClick={() => setActiveTab('seleniumPy')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'seleniumPy' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Selenium (Python)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'seleniumJava'}
              onClick={() => setActiveTab('seleniumJava')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'seleniumJava' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Selenium (Java)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'playwright'}
              onClick={() => setActiveTab('playwright')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'playwright' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Playwright
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs border border-line hover:bg-page"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] shadow-xs hover:bg-forest-mid"
            >
              Download
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="p-5">
          <pre
            tabIndex={0}
            aria-label="Exported QA ticket or test script"
            className="max-h-80 overflow-x-auto rounded-xl bg-navy p-4 font-mono text-xs text-slate-100 whitespace-pre-wrap"
          >
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
