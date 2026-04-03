// controllers/ticketsController.js
const { body, validationResult } = require('express-validator');
const { createTicket, getTickets } = require('../services/ticketService');

const validateAnalyze = [
  body('message')
    .isString()
    .withMessage('message must be a string')
    .trim()
    .isLength({ min: 5, max: 5000 })
    .withMessage('message must be between 5 and 5000 characters')
];

async function analyze(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  try {
    const ticket = await createTicket(req.body.message.trim());
    return res.status(201).json(ticket);
  } catch (err) {
    console.error('Analyze error:', err);
    return res.status(500).json({ error: 'Failed to analyze ticket' });
  }
}

async function list(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const tickets = await getTickets(limit);
    return res.json(tickets);
  } catch (err) {
    console.error('List error:', err);
    return res.status(500).json({ error: 'Failed to fetch tickets' });
  }
}

module.exports = { analyze, list, validateAnalyze };
