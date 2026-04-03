// config/keywords.js
// Central config for all classification and prioritization rules

const CATEGORIES = {
  Billing: {
    keywords: [
      'invoice', 'charge', 'payment', 'billing', 'subscription', 'price',
      'cost', 'fee', 'refund', 'overcharged', 'credit card', 'receipt',
      'discount', 'promo', 'coupon', 'tax', 'renewal', 'plan', 'upgrade',
      'downgrade', 'cancel', 'cancellation', 'money', 'paid', 'purchase'
    ],
    weight: 1.0
  },
  Technical: {
    keywords: [
      'error', 'bug', 'crash', 'broken', 'not working', 'issue', 'problem',
      'fail', 'failed', 'failure', 'down', 'outage', 'slow', 'performance',
      'timeout', 'exception', 'stack trace', '500', '404', 'cannot connect',
      'unable to', 'integration', 'api', 'server', 'database', 'login failed',
      'sync', 'import', 'export', 'install', 'update', 'upgrade failed'
    ],
    weight: 1.0
  },
  Account: {
    keywords: [
      'account', 'login', 'password', 'reset', 'username', 'email',
      'profile', 'settings', 'access', 'permission', 'locked', 'blocked',
      'two factor', '2fa', 'verify', 'verification', 'sign in', 'sign up',
      'register', 'deactivate', 'delete account', 'merge', 'transfer'
    ],
    weight: 1.0
  },
  'Feature Request': {
    keywords: [
      'feature', 'request', 'suggest', 'suggestion', 'would love', 'wish',
      'could you add', 'please add', 'enhancement', 'improvement', 'idea',
      'roadmap', 'plan to add', 'when will', 'support for', 'integrate with',
      'ability to', 'option to', 'allow us', 'it would be great'
    ],
    weight: 0.9
  }
};

const URGENCY_KEYWORDS = [
  'urgent', 'urgently', 'asap', 'immediately', 'critical', 'emergency',
  'down', 'outage', 'not working', 'broken', 'blocked', 'production',
  'revenue', 'losing', 'serious', 'severe', 'important', 'now', 'quickly',
  'crisis', 'disaster', 'halt', 'stopped'
];

const PRIORITY_SIGNALS = {
  P0: {
    keywords: [
      'production down', 'complete outage', 'all users', 'data loss',
      'security breach', 'hacked', 'compromised', 'critical bug',
      'revenue impact', 'cannot access', 'system down', 'everyone affected'
    ],
    boost: 4
  },
  P1: {
    keywords: [
      'urgent', 'asap', 'broken', 'not working', 'failing', 'down',
      'blocked', 'immediate', 'emergency', 'severe', 'many users',
      'major issue', 'significant'
    ],
    boost: 3
  },
  P2: {
    keywords: [
      'intermittent', 'sometimes', 'occasional', 'slow', 'degraded',
      'some users', 'workaround', 'minor issue'
    ],
    boost: 2
  },
  P3: {
    keywords: [
      'question', 'curious', 'wondering', 'suggestion', 'idea', 'when',
      'future', 'nice to have', 'cosmetic', 'typo'
    ],
    boost: 1
  }
};

// CUSTOM RULE: Security / Refund escalation
// Rationale: Tickets mentioning security threats or refund disputes carry
// elevated legal/financial risk and require immediate human review.
// These are escalated to P0/P1 regardless of other signals.
const CUSTOM_ESCALATION_RULES = [
  {
    name: 'Security Escalation',
    description: 'Security-related tickets are auto-escalated to P0',
    keywords: [
      'hack', 'hacked', 'breach', 'compromised', 'phishing', 'malware',
      'ransomware', 'unauthorized access', 'data leak', 'stolen', 'fraud',
      'identity theft', 'suspicious activity', 'vulnerability', 'exploit'
    ],
    forcePriority: 'P0',
    forceCategory: 'Technical',
    tag: 'SECURITY_ESCALATION'
  },
  {
    name: 'Refund Escalation',
    description: 'Refund requests older mentions are escalated to P1',
    keywords: [
      'refund', 'chargeback', 'dispute', 'never received', 'double charged',
      'unauthorized charge', 'fraudulent charge'
    ],
    forcePriority: 'P1',
    forceCategory: 'Billing',
    tag: 'REFUND_ESCALATION'
  }
];

module.exports = { CATEGORIES, URGENCY_KEYWORDS, PRIORITY_SIGNALS, CUSTOM_ESCALATION_RULES };
