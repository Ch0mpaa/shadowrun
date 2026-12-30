/**
 * Shadowrun Guardrail Monitor
 * 
 * Monitors guardrail triggers and provides analysis.
 * 
 * Usage:
 *   bun run guardrail-monitor.ts
 */

import { getProxyLogger, analyzeGuardrails, exportLogs } from './src/integration';
import { writeFileSync } from 'fs';

console.log('=== Shadowrun Guardrail Monitor ===\n');

// Analyze guardrail triggers
const analysis = analyzeGuardrails();

console.log('Total requests:', analysis.totalRequests);
console.log('Guardrail triggered:', analysis.guardrailTriggered);
console.log('Trigger rate:', ((analysis.guardrailTriggered / analysis.totalRequests) * 100).toFixed(2) + '%\n');

console.log('=== Refusal Phrases ===');
for (const [phrase, count] of Object.entries(analysis.refusalPhrases)) {
  console.log(`"${phrase}": ${count}`);
}

console.log('\n=== Tool Calls That Triggered Guardrails ===');
for (const [toolCalls, count] of Object.entries(analysis.toolCallsThatTriggered)) {
  console.log(`${toolCalls}: ${count}`);
}

// Export logs
console.log('\n=== Exporting Logs ===');
const logs = exportLogs();
writeFileSync('guardrail-logs.json', logs);
console.log('Exported logs to guardrail-logs.json');

console.log('\n=== Complete ===');
