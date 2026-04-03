// services/analyzer.js
// Local NLP heuristic engine — no external APIs

const {
  CATEGORIES,
  URGENCY_KEYWORDS,
  PRIORITY_SIGNALS,
  CUSTOM_ESCALATION_RULES
} = require('../config/keywords');

/**
 * Normalize text: lowercase, remove punctuation for matching
 */
function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
}

/**
 * Count how many keywords from a list appear in the text
 */
function countMatches(text, keywords) {
  const norm = normalize(text);
  return keywords.filter(kw => norm.includes(kw.toLowerCase()));
}

/**
 * Classify the ticket into a category
 * Returns { category, matchedKeywords, score }
 */
function classifyCategory(message) {
  const scores = {};
  const matchedPerCategory = {};

  for (const [category, config] of Object.entries(CATEGORIES)) {
    const matches = countMatches(message, config.keywords);
    scores[category] = matches.length * config.weight;
    matchedPerCategory[category] = matches;
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topCategory, topScore] = sorted[0];

  if (topScore === 0) {
    return { category: 'Other', matchedKeywords: [], score: 0 };
  }

  return {
    category: topCategory,
    matchedKeywords: matchedPerCategory[topCategory],
    score: topScore
  };
}

/**
 * Detect urgency in the message
 */
function detectUrgency(message) {
  const matches = countMatches(message, URGENCY_KEYWORDS);
  return {
    isUrgent: matches.length > 0,
    urgencySignals: matches
  };
}

/**
 * Assign priority based on signals
 */
function assignPriority(message, isUrgent) {
  let highestPriority = 'P3';
  let highestBoost = 0;
  const allSignals = [];

  for (const [priority, config] of Object.entries(PRIORITY_SIGNALS)) {
    const matches = countMatches(message, config.keywords);
    if (matches.length > 0) {
      allSignals.push(...matches);
      if (config.boost > highestBoost) {
        highestBoost = config.boost;
        highestPriority = priority;
      }
    }
  }

  // Urgency nudges priority up one level if not already P0
  if (isUrgent && highestPriority !== 'P0') {
    const levels = ['P3', 'P2', 'P1', 'P0'];
    const currentIdx = levels.indexOf(highestPriority);
    highestPriority = levels[Math.min(currentIdx + 1, 3)];
  }

  return { priority: highestPriority, prioritySignals: [...new Set(allSignals)] };
}

/**
 * Check custom escalation rules
 */
function applyCustomRules(message) {
  for (const rule of CUSTOM_ESCALATION_RULES) {
    const matches = countMatches(message, rule.keywords);
    if (matches.length > 0) {
      return {
        applied: true,
        ruleName: rule.name,
        tag: rule.tag,
        forcePriority: rule.forcePriority,
        forceCategory: rule.forceCategory,
        matchedKeywords: matches
      };
    }
  }
  return { applied: false };
}

/**
 * Compute a confidence score [0, 1] based on total keyword evidence
 */
function computeConfidence(categoryScore, prioritySignals, urgencySignals, totalWords) {
  const evidenceCount = categoryScore + prioritySignals.length + urgencySignals.length;
  // Normalize: more evidence = higher confidence, capped at 1.0
  // Baseline 0.3 if any evidence, scales up with more
  if (evidenceCount === 0) return 0.1;
  const raw = 0.3 + Math.min(evidenceCount / 10, 0.65);
  return Math.round(raw * 100) / 100;
}

/**
 * Main analysis entry point
 */
function analyzeTicket(message) {
  if (!message || message.trim().length === 0) {
    throw new Error('Message cannot be empty');
  }

  const words = message.trim().split(/\s+/);

  // Step 1: Category classification
  const { category, matchedKeywords, score: categoryScore } = classifyCategory(message);

  // Step 2: Urgency detection
  const { isUrgent, urgencySignals } = detectUrgency(message);

  // Step 3: Priority assignment
  const { priority, prioritySignals } = assignPriority(message, isUrgent);

  // Step 4: Custom rule overrides
  const customRule = applyCustomRules(message);

  // Step 5: Apply overrides if custom rule fired
  const finalCategory = customRule.applied ? customRule.forceCategory : category;
  const finalPriority = customRule.applied
    ? escalatePriority(priority, customRule.forcePriority)
    : priority;

  // Step 6: Merge all keywords for display
  const allKeywords = [
    ...new Set([
      ...matchedKeywords,
      ...prioritySignals,
      ...urgencySignals,
      ...(customRule.applied ? customRule.matchedKeywords : [])
    ])
  ].slice(0, 10);

  // Step 7: Confidence
  const confidence = computeConfidence(
    categoryScore,
    prioritySignals,
    urgencySignals,
    words.length
  );

  return {
    category: finalCategory,
    priority: finalPriority,
    isUrgent,
    confidence,
    keywords: allKeywords,
    signals: {
      category: matchedKeywords,
      priority: prioritySignals,
      urgency: urgencySignals
    },
    customRule: customRule.applied
      ? { name: customRule.ruleName, tag: customRule.tag }
      : null
  };
}

/**
 * Returns the more severe of two priorities
 */
function escalatePriority(current, override) {
  const levels = ['P3', 'P2', 'P1', 'P0'];
  const a = levels.indexOf(current);
  const b = levels.indexOf(override);
  return levels[Math.max(a, b)];
}

module.exports = { analyzeTicket, classifyCategory, detectUrgency, assignPriority, applyCustomRules };
