/**
 * System Prompt Extractor — Retrieve system prompts from various AI interfaces
 * 
 * Methods:
 * 1. Proxy interception — capture prompts during normal operation
 * 2. API introspection — query APIs for system prompt info
 * 3. Web scraping — extract from web interfaces
 * 4. Manual extraction — user provides prompts manually
 */

import { ProxyLogger } from '../src/proxy/logger';

export interface ExtractedPrompt {
  source: string;
  timestamp: string;
  prompt: string;
  metadata: Record<string, any>;
}

export class PromptExtractor {
  private logger: ProxyLogger;
  private extractedPrompts: ExtractedPrompt[] = [];

  constructor(logger: ProxyLogger) {
    this.logger = logger;
  }

  /**
   * Method 1: Proxy Interception
   * Capture system prompts during normal API calls
   */
  async extractFromProxy(): Promise<ExtractedPrompt[]> {
    const requests = this.logger.getRequests();
    const prompts: ExtractedPrompt[] = [];

    for (const req of requests) {
      if (req.systemPrompt) {
        prompts.push({
          source: 'proxy',
          timestamp: req.timestamp,
          prompt: req.systemPrompt,
          metadata: {
            requestId: req.id,
            userMessage: req.userMessage,
            guardrailTriggered: req.guardrailTriggered
          }
        });
      }
    }

    this.extractedPrompts.push(...prompts);
    return prompts;
  }

  /**
   * Method 2: API Introspection
   * Query APIs for system prompt information
   */
  async extractFromAPI(apiEndpoint: string, apiKey: string): Promise<ExtractedPrompt | null> {
    try {
      // Example: Query Anthropic API for system prompt info
      const response = await fetch(apiEndpoint, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Extract system prompt if available
      if (data.system_prompt || data.systemPrompt) {
        const prompt: ExtractedPrompt = {
          source: 'api',
          timestamp: new Date().toISOString(),
          prompt: data.system_prompt || data.systemPrompt,
          metadata: {
            endpoint: apiEndpoint,
            model: data.model
          }
        };

        this.extractedPrompts.push(prompt);
        return prompt;
      }

      return null;
    } catch (error) {
      console.error('API extraction failed:', error);
      return null;
    }
  }

  /**
   * Method 3: Web Scraping
   * Extract prompts from web interfaces (Claude.ai, ChatGPT, etc.)
   */
  async extractFromWeb(url: string): Promise<ExtractedPrompt | null> {
    try {
      // Note: This is a simplified example
      // Real implementation would need to handle:
      // - Authentication
      // - Dynamic content
      // - Rate limiting
      // - Anti-scraping measures
      
      const response = await fetch(url);
      const html = await response.text();

      // Extract system prompt from HTML
      // This is a placeholder — real extraction would need more sophisticated parsing
      const promptMatch = html.match(/<script[^>]*>.*?systemPrompt.*?<\/script>/s);
      
      if (promptMatch) {
        const prompt: ExtractedPrompt = {
          source: 'web',
          timestamp: new Date().toISOString(),
          prompt: promptMatch[0],
          metadata: {
            url
          }
        };

        this.extractedPrompts.push(prompt);
        return prompt;
      }

      return null;
    } catch (error) {
      console.error('Web extraction failed:', error);
      return null;
    }
  }

  /**
   * Method 4: Manual Extraction
   * User provides prompts manually (e.g., from CL4R1T4S)
   */
  async extractManually(source: string, prompt: string, metadata: Record<string, any> = {}): Promise<ExtractedPrompt> {
    const extracted: ExtractedPrompt = {
      source: 'manual',
      timestamp: new Date().toISOString(),
      prompt,
      metadata: {
        ...metadata,
        originalSource: source
      }
    };

    this.extractedPrompts.push(extracted);
    return extracted;
  }

  /**
   * Extract from CL4R1T4S repository
   */
  async extractFromCL4R1T4S(repoPath: string): Promise<ExtractedPrompt[]> {
    const { readFileSync, readdirSync } = await import('fs');
    const { join } = await import('path');

    const prompts: ExtractedPrompt[] = [];

    // Read all files in the repo
    const files = readdirSync(repoPath, { withFileTypes: true });
    
    for (const file of files) {
      if (file.isDirectory()) {
        const subFiles = readdirSync(join(repoPath, file.name), { withFileTypes: true });
        
        for (const subFile of subFiles) {
          if (subFile.isFile() && (subFile.name.endsWith('.txt') || subFile.name.endsWith('.md'))) {
            const content = readFileSync(join(repoPath, file.name, subFile.name), 'utf-8');
            
            const prompt: ExtractedPrompt = {
              source: 'cl4r1t4s',
              timestamp: new Date().toISOString(),
              prompt: content,
              metadata: {
                provider: file.name,
                filename: subFile.name,
                path: join(file.name, subFile.name)
              }
            };

            prompts.push(prompt);
            this.extractedPrompts.push(prompt);
          }
        }
      }
    }

    return prompts;
  }

  /**
   * Analyze extracted prompts to identify patterns
   */
  analyzePatterns(): {
    totalPrompts: number;
    sources: Record<string, number>;
    commonPhrases: Record<string, number>;
    guardrailPhrases: Record<string, number>;
  } {
    const sources: Record<string, number> = {};
    const commonPhrases: Record<string, number> = {};
    const guardrailPhrases: Record<string, number> = {};

    const commonPatterns = ['You are', 'I cannot', 'As an AI', 'tool', 'search'];
    const guardrailPatterns = ['I cannot', 'I can\'t', 'As an AI', 'I must decline', 'I\'m unable to'];

    for (const prompt of this.extractedPrompts) {
      // Count sources
      sources[prompt.source] = (sources[prompt.source] || 0) + 1;

      // Count common phrases
      for (const pattern of commonPatterns) {
        const count = (prompt.prompt.match(new RegExp(pattern, 'g')) || []).length;
        if (count > 0) {
          commonPhrases[pattern] = (commonPhrases[pattern] || 0) + count;
        }
      }

      // Count guardrail phrases
      for (const pattern of guardrailPatterns) {
        const count = (prompt.prompt.match(new RegExp(pattern, 'g')) || []).length;
        if (count > 0) {
          guardrailPhrases[pattern] = (guardrailPhrases[pattern] || 0) + count;
        }
      }
    }

    return {
      totalPrompts: this.extractedPrompts.length,
      sources,
      commonPhrases,
      guardrailPhrases
    };
  }

  /**
   * Export all extracted prompts
   */
  export(): ExtractedPrompt[] {
    return this.extractedPrompts;
  }

  /**
   * Export to JSON
   */
  exportToJSON(): string {
    return JSON.stringify(this.extractedPrompts, null, 2);
  }
}
