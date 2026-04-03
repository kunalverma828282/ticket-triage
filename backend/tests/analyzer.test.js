// tests/analyzer.test.js
const {
  analyzeTicket,
  classifyCategory,
  detectUrgency,
  assignPriority,
  applyCustomRules
} = require('../src/services/analyzer');

describe('classifyCategory', () => {
  test('classifies billing ticket', () => {
    const { category } = classifyCategory('I was charged twice on my invoice');
    expect(category).toBe('Billing');
  });

  test('classifies technical ticket', () => {
    const { category } = classifyCategory('The app keeps crashing with a 500 error');
    expect(category).toBe('Technical');
  });

  test('classifies account ticket', () => {
    const { category } = classifyCategory('I cannot login, my password reset is not working');
    expect(category).toBe('Account');
  });

  test('classifies feature request', () => {
    const { category } = classifyCategory('I would love a dark mode feature suggestion');
    expect(category).toBe('Feature Request');
  });

  test('returns Other for unrecognized text', () => {
    const { category } = classifyCategory('Hello there nice weather today');
    expect(category).toBe('Other');
  });
});

describe('detectUrgency', () => {
  test('detects urgent signal', () => {
    const { isUrgent } = detectUrgency('This is urgent, our system is down!');
    expect(isUrgent).toBe(true);
  });

  test('detects asap signal', () => {
    const { isUrgent } = detectUrgency('Please fix this asap');
    expect(isUrgent).toBe(true);
  });

  test('no urgency in calm message', () => {
    const { isUrgent } = detectUrgency('I have a question about my invoice');
    expect(isUrgent).toBe(false);
  });
});

describe('assignPriority', () => {
  test('assigns P0 for production down', () => {
    const { priority } = assignPriority('production down all users cannot access system down', true);
    expect(priority).toBe('P0');
  });

  test('assigns P1 or higher for urgent broken', () => {
  const { priority } = assignPriority('something is broken and urgent', true);
  // 'broken' and 'urgent' are both P1 signals; with urgency bump this can reach P0
  expect(['P0', 'P1']).toContain(priority);
});

  test('assigns P3 for question', () => {
    const { priority } = assignPriority('I have a question about your roadmap', false);
    expect(priority).toBe('P3');
  });

  test('urgency bumps P2 to P1', () => {
    const { priority } = assignPriority('the app is intermittently slow', true);
    // intermittent => P2, urgency bumps to P1
    expect(['P1', 'P0']).toContain(priority);
  });
});

describe('applyCustomRules', () => {
  test('escalates security tickets', () => {
    const result = applyCustomRules('I think my account was hacked and compromised');
    expect(result.applied).toBe(true);
    expect(result.forcePriority).toBe('P0');
    expect(result.tag).toBe('SECURITY_ESCALATION');
  });

  test('escalates refund tickets', () => {
    const result = applyCustomRules('I need a refund for the unauthorized charge');
    expect(result.applied).toBe(true);
    expect(result.forcePriority).toBe('P1');
    expect(result.tag).toBe('REFUND_ESCALATION');
  });

  test('no custom rule for normal ticket', () => {
    const result = applyCustomRules('Can you add a dark mode please');
    expect(result.applied).toBe(false);
  });
});

describe('analyzeTicket (end-to-end)', () => {
  test('full analysis of billing ticket', () => {
    const result = analyzeTicket('I was overcharged on my invoice last month, please help asap');
    expect(result.category).toBe('Billing');
    expect(['P0', 'P1', 'P2']).toContain(result.priority);
    expect(result.isUrgent).toBe(true);
    expect(result.confidence).toBeGreaterThan(0.3);
    expect(Array.isArray(result.keywords)).toBe(true);
  });

  test('security ticket forces P0', () => {
    const result = analyzeTicket('I think someone hacked into my account and stole data');
    expect(result.priority).toBe('P0');
    expect(result.customRule).not.toBeNull();
    expect(result.customRule.tag).toBe('SECURITY_ESCALATION');
  });

  test('refund ticket forces P1', () => {
    const result = analyzeTicket('I need a refund, I was double charged');
    expect(result.priority).toBe('P1');
    expect(result.customRule.tag).toBe('REFUND_ESCALATION');
  });

  test('throws on empty message', () => {
    expect(() => analyzeTicket('')).toThrow();
  });

  test('returns confidence between 0 and 1', () => {
    const result = analyzeTicket('The login page is broken for all users');
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });
});
