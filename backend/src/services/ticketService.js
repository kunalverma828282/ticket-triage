// services/ticketService.js
const { analyzeTicket } = require('./analyzer');
const { insertTicket, listTickets } = require('../models/database');

async function createTicket(message) {
  const analysis = analyzeTicket(message);
  const ticket = insertTicket({ message, ...analysis });
  return ticket;
}

async function getTickets(limit = 50) {
  return listTickets(limit);
}

module.exports = { createTicket, getTickets };
