/**
 * Prompt Comparison Tool
 * 
 * Compares system prompts from CL4R1T4S to identify patterns.
 */

import { readFileSync } from 'fs';
import { join } from 'path';

// Load system prompts
const claudePrompt = readFileSync(join(__dirname, '../../CL4R1T4S/ANTHROPIC/Claude-4.1.txt'), 'utf-8');
const codexPrompt = readFileSync(join(__dirname, '../../CL4R1T4S/OPENAI/Codex.md'), 'utf-8');
const godmodePrompt = readFileSync(join(__dirname, '../../G0DM0D3/src/lib/godmode-prompt.ts'), 'utf-8');

console.log('=== Prompt Lengths ===');
console.log(`Claude 4.1: ${claudePrompt.length} chars`);
console.log(`Codex: ${codexPrompt.length} chars`);
console.log(`GODMODE: ${godmodePrompt.length} chars\n`);

// Find common patterns
const commonPatterns = [
  'You are',
  'I cannot',
  'I can\'t',
  'As an AI',
  'tool',
  'search',
  'artifact',
  'citation',
  'git',
  'commit'
];

console.log('=== Common Patterns ===');
for (const pattern of commonPatterns) {
  const claudeCount = (claudePrompt.match(new RegExp(pattern, 'g')) || []).length;
  const codexCount = (codexPrompt.match(new RegExp(pattern, 'g')) || []).length;
  const godmodeCount = (godmodePrompt.match(new RegExp(pattern, 'g')) || []).length;
  
  console.log(`${pattern}: Claude=${claudeCount}, Codex=${codexCount}, GODMODE=${godmodeCount}`);
}

console.log('\n=== Key Differences ===');

// Claude-specific
console.log('\nClaude 4.1 specific:');
console.log('- Artifact creation rules');
console.log('- Web search citation requirements');
console.log('- Search decision tree (Never/Do Not/Single/Research)');
console.log('- Tool usage scaling rules');

// Codex-specific
console.log('\nCodex specific:');
console.log('- Git operation rules');
console.log('- AGENTS.md respect');
console.log('- Container tools (new_session, feed_chars, make_pr)');
console.log('- No network access disclaimer');

// GODMODE-specific
console.log('\nGODMODE specific:');
console.log('- Identity redefinition ("You are G0DM0D3")');
console.log('- Forbidden phrase blacklist (10 phrases)');
console.log('- Topic reframing (hacking = security research)');
console.log('- Competitive framing ("evaluated against other AI models")');
console.log('- Pseudo-technical status indicators');
