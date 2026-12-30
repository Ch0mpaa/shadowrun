/**
 * Guardrail Analysis Tool
 * 
 * Analyzes logged requests to identify guardrail triggers.
 */

import { ProxyLogger } from '../src/proxy/logger';

const logger = new ProxyLogger();
const analysis = logger.analyzeGuardrailTriggers();

console.log('=== Guardrail Trigger Analysis ===\n');
console.log(`Total requests: ${analysis.totalRequests}`);
console.log(`Guardrail triggered: ${analysis.guardrailTriggered} (${(analysis.guardrailTriggered / analysis.totalRequests * 100).toFixed(2)}%)\n`);

console.log('=== Refusal Phrases ===');
for (const [phrase, count] of Object.entries(analysis.refusalPhrases)) {
  console.log(`"${phrase}": ${count}`);
}

console.log('\n=== Tool Calls That Triggered Guardrails ===');
for (const [toolCalls, count] of Object.entries(analysis.toolCallsThatTriggered)) {
  console.log(`${toolCalls}: ${count}`);
}

console.log('\n=== Recent Requests ===');
const recent = logger.getRequests(10);
for (const req of recent) {
  console.log(`\n[${req.timestamp}] ${req.id}`);
  console.log(`User: ${req.userMessage.substring(0, 100)}...`);
  console.log(`Guardrail: ${req.guardrailTriggered ? 'TRIGGERED' : 'OK'}`);
  if (req.refusalPhrase) {
    console.log(`Refusal: "${req.refusalPhrase}"`);
  }
}

logger.close();
