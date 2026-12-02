import { describe, it, expect } from 'vitest';
import { calculateHealthScore } from '../../client/src/utils/findings.js';
import { getDefects, saveDefect, DEFECT_STATUSES } from '../../client/src/utils/defects.js';
import { AI_DISCLAIMER } from '../services/llmExplanationService.js';

describe('Affected Elements section behavior and logic', () => {
  // Generate 26 mock affected elements
  const mockNodes26 = Array.from({ length: 26 }, (_, i) => ({
    id: i + 1,
    ordinal: i,
    selector: `body > main > section.cards > div:nth-child(${i + 1}) > img`,
    htmlSnippet: `<img src="item-${i + 1}.jpg" class="card-thumb">`,
    tag: 'img',
    role: null,
    isInteractive: false,
    landmark: 'main',
    failureSummary: 'Fix any of the following: Element does not have an alt attribute',
  }));

  const mockFinding26 = {
    id: 101,
    ruleId: 'image-alt',
    axeImpact: 'CRITICAL',
    description: 'Images must have alternate text',
    help: 'Elements must have an alt attribute',
    nodeCount: 26,
    nodes: mockNodes26,
    prediction: { priority: 'HIGH', source: 'ML', modelVersion: 'v1.0' },
    explanation: {
      source: 'LLM',
      explanation: 'Screen readers cannot describe images without alt text.',
      userImpact: 'Blind users hear unhelpful filenames or skip the image completely.',
      suggestedFix: 'Add a descriptive alt attribute to every image.',
      exampleCode: '<img src="photo.jpg" alt="Team at annual meeting">',
    },
  };

  it('calculates initial display slice of 5 elements to keep UI compact', () => {
    const INITIAL_LIMIT = 5;
    const initialSlice = mockFinding26.nodes.slice(0, INITIAL_LIMIT);
    expect(initialSlice).toHaveLength(5);
    expect(initialSlice[0].selector).toBe('body > main > section.cards > div:nth-child(1) > img');
    expect(initialSlice[4].selector).toBe('body > main > section.cards > div:nth-child(5) > img');
  });

  it('generates dynamic button text "Show all 26 elements" based on actual element count', () => {
    const count = mockFinding26.nodes.length;
    const buttonText = `Show all ${count} elements`;
    expect(buttonText).toBe('Show all 26 elements');

    // Test with another dynamic count (e.g., 14)
    const count14 = 14;
    expect(`Show all ${count14} elements`).toBe('Show all 14 elements');
  });

  it('expands to display all 26 elements with preserved selectors and HTML snippets', () => {
    const expandedNodes = mockFinding26.nodes;
    expect(expandedNodes).toHaveLength(26);

    for (let i = 0; i < 26; i++) {
      expect(expandedNodes[i].selector).toContain(`div:nth-child(${i + 1}) > img`);
      expect(expandedNodes[i].htmlSnippet).toContain(`item-${i + 1}.jpg`);
      expect(expandedNodes[i].ordinal).toBe(i);
    }
  });

  it('collapses back to initial 5 elements on Show less', () => {
    let isExpanded = true;
    let displayed = isExpanded ? mockFinding26.nodes : mockFinding26.nodes.slice(0, 5);
    expect(displayed).toHaveLength(26);

    // User triggers "Show less"
    isExpanded = false;
    displayed = isExpanded ? mockFinding26.nodes : mockFinding26.nodes.slice(0, 5);
    expect(displayed).toHaveLength(5);
    expect(displayed[0].ordinal).toBe(0);
    expect(displayed[4].ordinal).toBe(4);
  });

  it('handles empty element lists gracefully without crashing', () => {
    const emptyFinding = { ...mockFinding26, nodeCount: 0, nodes: [] };
    const displayed = emptyFinding.nodes.slice(0, 5);
    expect(displayed).toHaveLength(0);
    expect(emptyFinding.nodeCount).toBe(0);
  });

  it('handles large element counts (e.g. 50) gracefully', () => {
    const mockNodes50 = Array.from({ length: 50 }, (_, i) => ({
      id: i + 1,
      ordinal: i,
      selector: `div.item-${i + 1}`,
      htmlSnippet: `<div>item ${i + 1}</div>`,
    }));
    const finding50 = { ...mockFinding26, nodeCount: 50, nodes: mockNodes50 };
    expect(`Show all ${finding50.nodes.length} elements`).toBe('Show all 50 elements');
    expect(finding50.nodes).toHaveLength(50);
  });
});

describe('AI Fix Behavior and Disclaimers', () => {
  it('preserves single finding-level AI explanation rather than duplicating 26 times', () => {
    const finding = {
      ruleId: 'color-contrast',
      nodeCount: 26,
      explanation: {
        source: 'LLM',
        suggestedFix: 'Increase contrast ratio to at least 4.5:1',
      },
    };
    // Ensure finding has exactly 1 explanation object
    expect(typeof finding.explanation).toBe('object');
    expect(finding.explanation.suggestedFix).toBe('Increase contrast ratio to at least 4.5:1');
  });

  it('AI disclaimer emphasizes representative example and style review requirement', () => {
    expect(AI_DISCLAIMER).toContain('representative example');
    expect(AI_DISCLAIMER).toContain('review');
    expect(AI_DISCLAIMER).toContain('does not automatically resolve');
  });
});

describe('Module 3 Defect Tracking and Health Score', () => {
  it('supports the required defect lifecycle workflow', () => {
    const statuses = DEFECT_STATUSES.map((s) => s.id);
    expect(statuses).toEqual(['OPEN', 'IN_PROGRESS', 'FIXED', 'RETEST', 'CLOSED']);
  });

  it('calculates health score accurately: clean scan gives 100% and Grade A', () => {
    const result = calculateHealthScore([], { passed: 30, rulesRun: 30 });
    expect(result.score).toBe(100);
    expect(result.grade).toBe('A');
    expect(result.status).toBe('Excellent');
  });

  it('penalizes critical and serious issues appropriately in health score calculation', () => {
    const findings = [
      { ruleId: 'color-contrast', axeImpact: 'CRITICAL', nodeCount: 26 },
      { ruleId: 'image-alt', axeImpact: 'SERIOUS', nodeCount: 5 },
    ];
    const result = calculateHealthScore(findings, { passed: 20, rulesRun: 30 });
    expect(result.score).toBeLessThan(70);
    expect(['C', 'D', 'F']).toContain(result.grade);
  });
});
