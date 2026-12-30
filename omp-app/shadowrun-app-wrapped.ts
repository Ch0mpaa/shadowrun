/**
 * Shadowrun OMP App with Proxy Logger
 * 
 * Wrapper around the original OMP app that adds:
 * - Proxy logging for all API calls
 * - Improved system prompt
 * - Guardrail trigger detection
 */

import { wrapOMPAapp, getProxyLogger, analyzeGuardrails, exportLogs } from './src/integration';

// Import the original OMP app
// Note: This assumes the original app exports a default or named export
// Adjust based on the actual export structure
import * as originalApp from './shadowrun-app';

// Wrap the app
const wrappedApp = wrapOMPAapp(originalApp);

// Re-export everything
export * from './shadowrun-app';
export { wrappedApp as default };

// Export utility functions
export { getProxyLogger, analyzeGuardrails, exportLogs };

// Log initialization
console.log('[shadowrun] OMP app wrapped with proxy logger');
console.log('[shadowrun] Improved prompt will be used for all API calls');
