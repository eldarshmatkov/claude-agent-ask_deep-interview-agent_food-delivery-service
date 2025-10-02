import { query, type SDKAssistantMessage } from '@anthropic-ai/claude-agent-sdk';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ConversationMessage } from '../types';
import { config } from '../../config/bot-config';

/**
 * ClaudeInterviewAgent - Handles all Claude SDK interactions for conducting interviews
 *
 * Features:
 * - Streams responses from Claude using Agent SDK
 * - Manages conversation context per session
 * - Tracks interview block transitions
 * - Handles tool calls for file operations
 * - Generates final analysis and insights
 * - Real-time transcript saving via hooks
 */
export class ClaudeInterviewAgent {
  private systemPrompt: string = '';
  private isInitialized: boolean = false;
  private interviewGuidePath: string;
  private sessionContexts: Map<string, ConversationMessage[]> = new Map();

  constructor(interviewGuidePath: string = './config/interview-guide.md') {
    this.interviewGuidePath = interviewGuidePath;
    console.log('[ClaudeAgent] Initialized with interview guide:', interviewGuidePath);
  }

  /**
   * Initialize the agent by loading the interview guide
   * This must be called before any other operations
   */
  async initialize(): Promise<void> {
    try {
      // Validate API key
      if (!config.anthropicApiKey) {
        throw new Error('ANTHROPIC_API_KEY is not configured');
      }

      // Load interview guide as system prompt
      const absolutePath = path.resolve(this.interviewGuidePath);
      console.log('[ClaudeAgent] Loading interview guide from:', absolutePath);

      this.systemPrompt = await fs.readFile(absolutePath, 'utf-8');

      if (!this.systemPrompt || this.systemPrompt.trim().length === 0) {
        throw new Error('Interview guide is empty');
      }

      this.isInitialized = true;

      console.log('[ClaudeAgent] Successfully initialized', {
        systemPromptLength: this.systemPrompt.length,
        apiKeyConfigured: true,
      });
    } catch (error) {
      console.error('[ClaudeAgent] Initialization failed', {
        error: error instanceof Error ? error.message : String(error),
        path: this.interviewGuidePath,
      });
      throw new Error(
        `Failed to initialize Claude Agent: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Validates that the agent is initialized
   * @private
   */
  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('ClaudeInterviewAgent is not initialized. Call initialize() first.');
    }
  }

  /**
   * Start a new interview session
   * @param sessionId - Unique identifier for this interview session
   * @param userName - Name of the respondent
   * @param profession - Profession of the respondent
   * @returns The initial greeting message from Claude
   */
  async startInterview(
    sessionId: string,
    userName: string,
    profession: string
  ): Promise<string> {
    this.ensureInitialized();

    console.log('[ClaudeAgent] Starting new interview', {
      sessionId,
      userName,
      profession,
    });

    // Initialize empty context for this session
    this.sessionContexts.set(sessionId, []);

    // Create the initial prompt to Claude
    const initialPrompt = `The respondent has provided their information:
Name: ${userName}
Profession: ${profession}

Now begin the interview introduction as specified in your instructions.`;

    try {
      // Get Claude's initial response
      const response = await this.processMessage(sessionId, initialPrompt, true);

      console.log('[ClaudeAgent] Interview started successfully', {
        sessionId,
        responseLength: response.length,
      });

      return response;
    } catch (error) {
      console.error('[ClaudeAgent] Failed to start interview', {
        sessionId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(
        `Failed to start interview: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Process a user message and get Claude's response
   * @param sessionId - Session identifier
   * @param userMessage - The user's message
   * @param isSystemMessage - Whether this is a system message (not visible to user)
   * @returns Claude's response
   */
  async processMessage(
    sessionId: string,
    userMessage: string,
    isSystemMessage: boolean = false
  ): Promise<string> {
    this.ensureInitialized();

    console.log('[ClaudeAgent] Processing message', {
      sessionId,
      messageLength: userMessage.length,
      isSystemMessage,
    });

    // Get or initialize conversation context
    let context = this.sessionContexts.get(sessionId);
    if (!context) {
      console.warn('[ClaudeAgent] Session context not found, initializing new context', {
        sessionId,
      });
      context = [];
      this.sessionContexts.set(sessionId, context);
    }

    // Add user message to context (unless it's a system message)
    if (!isSystemMessage) {
      context.push({
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
      });
    }

    try {
      // Build the full conversation history for Claude
      const conversationHistory = this.buildConversationPrompt(context, userMessage, isSystemMessage);

      console.log('[ClaudeAgent] Querying Claude API', {
        sessionId,
        contextMessages: context.length,
        totalPromptLength: conversationHistory.length,
      });

      // Query Claude with streaming
      const stream = query({
        prompt: conversationHistory,
        options: {
          systemPrompt: this.systemPrompt,
          model: 'claude-3-5-sonnet-20241022',
          // Allow file operations for transcript management
          allowedTools: ['read_file', 'write_file', 'edit_file'],
          additionalDirectories: [config.transcriptBasePath],
        },
      });

      // Collect the complete response
      let fullResponse = '';
      let messageCount = 0;

      for await (const message of stream) {
        messageCount++;

        // Handle assistant messages
        if (message.type === 'assistant') {
          const assistantMsg = message as SDKAssistantMessage;
          // Extract text content from the message
          const textContent = assistantMsg.message.content
            .filter((c: any) => c.type === 'text')
            .map((c: any) => c.text)
            .join('');

          if (textContent) {
            fullResponse += textContent;

            console.log('[ClaudeAgent] Received message chunk', {
              sessionId,
              chunkNumber: messageCount,
              chunkLength: textContent.length,
              totalLength: fullResponse.length,
            });
          }

          // Log tool calls if any
          const toolUses = assistantMsg.message.content.filter((c: any) => c.type === 'tool_use');
          if (toolUses.length > 0) {
            console.log('[ClaudeAgent] Tool calls detected', {
              sessionId,
              toolCount: toolUses.length,
              tools: toolUses.map((tc: any) => tc.name),
            });
          }
        }
      }

      // Add assistant response to context
      context.push({
        role: 'assistant',
        content: fullResponse,
        timestamp: new Date(),
      });

      console.log('[ClaudeAgent] Message processed successfully', {
        sessionId,
        responseLength: fullResponse.length,
        totalContextMessages: context.length,
      });

      return fullResponse;
    } catch (error) {
      console.error('[ClaudeAgent] Failed to process message', {
        sessionId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      // Don't lose the context on error
      if (error instanceof Error && error.message.includes('rate limit')) {
        throw new Error('Claude API rate limit exceeded. Please wait a moment and try again.');
      }

      throw new Error(
        `Failed to get response from Claude: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Build the conversation prompt for Claude from context
   * @private
   */
  private buildConversationPrompt(
    context: ConversationMessage[],
    currentMessage: string,
    isSystemMessage: boolean
  ): string {
    if (context.length === 0 && isSystemMessage) {
      // First message (system initialization)
      return currentMessage;
    }

    // Build conversation history
    let prompt = '';

    // Add historical context
    for (const msg of context) {
      if (msg.role === 'user') {
        prompt += `Respondent: ${msg.content}\n\n`;
      } else {
        prompt += `Interviewer: ${msg.content}\n\n`;
      }
    }

    // Add current message if not already in context
    if (!isSystemMessage) {
      prompt += `Respondent: ${currentMessage}\n\n`;
    } else if (context.length > 0) {
      // System message with existing context
      prompt += `\n${currentMessage}\n\n`;
    }

    prompt += `Please respond as the interviewer, following the interview guide structure.`;

    return prompt;
  }

  /**
   * End the interview and generate final analysis
   * @param sessionId - Session identifier
   * @returns The final analysis and insights
   */
  async endInterview(sessionId: string): Promise<string> {
    this.ensureInitialized();

    console.log('[ClaudeAgent] Ending interview', { sessionId });

    const context = this.sessionContexts.get(sessionId);
    if (!context || context.length === 0) {
      console.warn('[ClaudeAgent] No conversation context found for session', { sessionId });
      return 'Interview ended. No conversation history available for analysis.';
    }

    try {
      // Request analysis from Claude
      const analysisPrompt = `The interview is now complete. Please provide a comprehensive analysis based on our conversation. Include:

1. **Key patterns** - What patterns did you notice in their usage behavior?
2. **Main motivations** - Why does this person use food delivery services?
3. **Top satisfaction factors** - What do they value most?
4. **Main pain points** - What are their biggest frustrations?

Please provide this analysis in Russian, formatted clearly.`;

      const analysis = await this.processMessage(sessionId, analysisPrompt, true);

      console.log('[ClaudeAgent] Generated interview analysis', {
        sessionId,
        analysisLength: analysis.length,
      });

      // Clean up session context
      this.sessionContexts.delete(sessionId);

      console.log('[ClaudeAgent] Interview ended successfully', {
        sessionId,
        messagesProcessed: context.length,
      });

      return analysis;
    } catch (error) {
      console.error('[ClaudeAgent] Failed to generate interview analysis', {
        sessionId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(
        `Failed to generate analysis: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Get the full conversation history for a session
   * @param sessionId - Session identifier
   * @returns Array of conversation messages
   */
  getConversationHistory(sessionId: string): ConversationMessage[] {
    const context = this.sessionContexts.get(sessionId);
    return context ? [...context] : [];
  }

  /**
   * Detect which interview block the conversation is currently in
   * @param sessionId - Session identifier
   * @returns The current block name
   */
  detectCurrentBlock(sessionId: string): string {
    const context = this.sessionContexts.get(sessionId);
    if (!context || context.length === 0) {
      return 'intro';
    }

    // Analyze the last few messages to determine the block
    const recentMessages = context.slice(-5);
    const recentText = recentMessages
      .map(m => m.content.toLowerCase())
      .join(' ');

    // Block detection heuristics based on keywords
    if (recentText.includes('анализ') || recentText.includes('выводы')) {
      return 'conclusion';
    }

    if (
      recentText.includes('проблем') ||
      recentText.includes('трудност') ||
      recentText.includes('раздражает')
    ) {
      return 'block4';
    }

    if (
      recentText.includes('нравится') ||
      recentText.includes('положительн') ||
      recentText.includes('восхищ')
    ) {
      return 'block3';
    }

    if (
      recentText.includes('потребност') ||
      recentText.includes('мотив') ||
      recentText.includes('ситуац')
    ) {
      return 'block2';
    }

    if (
      recentText.includes('сервис') ||
      recentText.includes('заказ') ||
      recentText.includes('доставк')
    ) {
      return 'block1';
    }

    // Default based on message count
    const messageCount = context.length;
    if (messageCount < 6) return 'intro';
    if (messageCount < 12) return 'block1';
    if (messageCount < 18) return 'block2';
    if (messageCount < 24) return 'block3';
    if (messageCount < 30) return 'block4';
    return 'conclusion';
  }

  /**
   * Clear session context (useful for testing or cleanup)
   * @param sessionId - Session identifier
   */
  clearSession(sessionId: string): void {
    this.sessionContexts.delete(sessionId);
    console.log('[ClaudeAgent] Cleared session context', { sessionId });
  }

  /**
   * Get all active session IDs
   * @returns Array of session IDs
   */
  getActiveSessions(): string[] {
    return Array.from(this.sessionContexts.keys());
  }

  /**
   * Get statistics about active sessions
   * @returns Statistics object
   */
  getSessionStats(): {
    totalSessions: number;
    totalMessages: number;
    averageMessagesPerSession: number;
  } {
    const sessions = Array.from(this.sessionContexts.values());
    const totalMessages = sessions.reduce((sum, ctx) => sum + ctx.length, 0);

    return {
      totalSessions: sessions.length,
      totalMessages,
      averageMessagesPerSession: sessions.length > 0 ? totalMessages / sessions.length : 0,
    };
  }
}

/**
 * Create and export a singleton instance for convenience
 */
export const claudeAgent = new ClaudeInterviewAgent();

/**
 * Helper function to create an agent with custom configuration
 */
export function createClaudeAgent(interviewGuidePath?: string): ClaudeInterviewAgent {
  return new ClaudeInterviewAgent(interviewGuidePath);
}
