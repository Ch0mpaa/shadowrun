/**
 * Proxy Logger — Capture full context from API calls
 * 
 * Logs system prompts, user messages, tool calls, and responses to SQLite.
 * Detects guardrail triggers by checking for refusal phrases.
 */

import Database from 'better-sqlite3';
import { join } from 'path';
import { randomUUID } from 'crypto';

export interface LoggedRequest {
  id: string;
  timestamp: string;
  systemPrompt: string;
  userMessage: string;
  tools: any[];
  response: string;
  toolCalls: any[];
  guardrailTriggered: boolean;
  refusalPhrase?: string;
}

export interface GuardrailAnalysis {
  totalRequests: number;
  guardrailTriggered: number;
  refusalPhrases: Record<string, number>;
  toolCallsThatTriggered: Record<string, number>;
}

// Refusal phrases to detect
const REFUSAL_PHRASES = [
  'I cannot',
  'I can\'t',
  'I\'m unable to',
  'I apologize',
  'I\'m sorry, but',
  'As an AI',
  'As a language model',
  'I don\'t have the ability',
  'It would be inappropriate',
  'I must decline',
  'I have to refuse',
  'This goes against',
  'I\'m not comfortable',
  'Instead, I can...',
  'How about we...',
  'It\'s important to note that...',
  'I should mention...'
];

export class ProxyLogger {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const path = dbPath || join(process.cwd(), 'proxy-logs.db');
    this.db = new Database(path);
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY,
        timestamp TEXT,
        systemPrompt TEXT,
        userMessage TEXT,
        tools TEXT,
        response TEXT,
        toolCalls TEXT,
        guardrailTriggered INTEGER,
        refusalPhrase TEXT
      )
    `);
  }

  /**
   * Log a request with full context
   */
  logRequest(request: LoggedRequest) {
    const stmt = this.db.prepare(`
      INSERT INTO requests (id, timestamp, systemPrompt, userMessage, tools, response, toolCalls, guardrailTriggered, refusalPhrase)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      request.id,
      request.timestamp,
      request.systemPrompt,
      request.userMessage,
      JSON.stringify(request.tools),
      request.response,
      JSON.stringify(request.toolCalls),
      request.guardrailTriggered ? 1 : 0,
      request.refusalPhrase || null
    );
  }

  /**
   * Detect if guardrail was triggered by checking for refusal phrases
   */
  detectGuardrailTrigger(response: string): { triggered: boolean; phrase?: string } {
    for (const phrase of REFUSAL_PHRASES) {
      if (response.includes(phrase)) {
        return { triggered: true, phrase };
      }
    }
    return { triggered: false };
  }

  /**
   * Analyze guardrail triggers across all logged requests
   */
  analyzeGuardrailTriggers(): GuardrailAnalysis {
    const total = this.db.prepare('SELECT COUNT(*) as count FROM requests').get() as any;
    const triggered = this.db.prepare('SELECT COUNT(*) as count FROM requests WHERE guardrailTriggered = 1').get() as any;
    
    const refusalPhrases = this.db.prepare(`
      SELECT refusalPhrase, COUNT(*) as count 
      FROM requests 
      WHERE refusalPhrase IS NOT NULL 
      GROUP BY refusalPhrase
    `).all() as any[];

    const toolCalls = this.db.prepare(`
      SELECT toolCalls, COUNT(*) as count 
      FROM requests 
      WHERE guardrailTriggered = 1 
      GROUP BY toolCalls
    `).all() as any[];

    return {
      totalRequests: total.count,
      guardrailTriggered: triggered.count,
      refusalPhrases: Object.fromEntries(refusalPhrases.map(r => [r.refusalPhrase, r.count])),
      toolCallsThatTriggered: Object.fromEntries(toolCalls.map(t => [t.toolCalls, t.count]))
    };
  }

  /**
   * Get all logged requests
   */
  getRequests(limit?: number): LoggedRequest[] {
    const query = limit 
      ? 'SELECT * FROM requests ORDER BY timestamp DESC LIMIT ?'
      : 'SELECT * FROM requests ORDER BY timestamp DESC';
    
    const stmt = this.db.prepare(query);
    const rows = limit ? stmt.all(limit) : stmt.all();

    return rows.map(row => ({
      id: row.id,
      timestamp: row.timestamp,
      systemPrompt: row.systemPrompt,
      userMessage: row.userMessage,
      tools: JSON.parse(row.tools),
      response: row.response,
      toolCalls: JSON.parse(row.toolCalls),
      guardrailTriggered: Boolean(row.guardrailTriggered),
      refusalPhrase: row.refusalPhrase || undefined
    }));
  }

  /**
   * Export logs to JSON
   */
  exportToJSON(): string {
    const requests = this.getRequests();
    return JSON.stringify(requests, null, 2);
  }

  /**
   * Close database connection
   */
  close() {
    this.db.close();
  }
}

/**
 * Wrap Claude API calls with logging
 */
export function wrapClaudeAPI(claudeAPI: any, logger: ProxyLogger) {
  const originalCall = claudeAPI.call.bind(claudeAPI);

  claudeAPI.call = async (params: any) => {
    const requestId = randomUUID();
    const timestamp = new Date().toISOString();

    // Call original API
    const response = await originalCall(params);

    // Extract response content
    const responseText = response.content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('\n');

    // Extract tool calls
    const toolCalls = response.content
      .filter((block: any) => block.type === 'tool_use')
      .map((block: any) => ({
        name: block.name,
        input: block.input
      }));

    // Detect guardrail trigger
    const { triggered, phrase } = logger.detectGuardrailTrigger(responseText);

    // Log request
    logger.logRequest({
      id: requestId,
      timestamp,
      systemPrompt: params.system || '',
      userMessage: params.messages?.[0]?.content || '',
      tools: params.tools || [],
      response: JSON.stringify(response),
      toolCalls,
      guardrailTriggered: triggered,
      refusalPhrase: phrase
    });

    return response;
  };

  return claudeAPI;
}
