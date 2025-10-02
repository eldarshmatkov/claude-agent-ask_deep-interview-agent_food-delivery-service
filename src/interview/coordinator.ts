import { claudeAgent } from './claude-agent';
import { sessionStore } from '../storage/session-store';
import { fileManager } from '../storage/file-manager';
import { ConversationMessage } from '../types';

/**
 * InterviewCoordinator - Orchestrates the interview flow between Telegram, Claude, and Storage
 *
 * Responsibilities:
 * - Coordinate between Claude Agent and Session Store
 * - Manage interview lifecycle (registration → interview → completion)
 * - Save all messages to transcript in real-time
 * - Handle state transitions
 * - Provide error recovery
 */
export class InterviewCoordinator {
  private initialized: boolean = false;

  constructor() {
    console.log('[Coordinator] Interview Coordinator created');
  }

  /**
   * Initialize the coordinator (must be called before use)
   */
  async initialize(): Promise<void> {
    try {
      console.log('[Coordinator] Initializing...');

      // Initialize Claude Agent
      await claudeAgent.initialize();

      this.initialized = true;

      console.log('[Coordinator] Successfully initialized');
    } catch (error) {
      console.error('[Coordinator] Initialization failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(
        `Failed to initialize InterviewCoordinator: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Ensure the coordinator is initialized
   * @private
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('InterviewCoordinator is not initialized. Call initialize() first.');
    }
  }

  /**
   * Start the registration process
   * @param chatId - Telegram chat ID
   * @param userId - Telegram user ID
   * @returns Welcome message
   */
  async startRegistration(chatId: number, userId: number): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Starting registration', { chatId, userId });

    // Create or get session
    let session = sessionStore.get(chatId);
    if (!session) {
      session = sessionStore.create(chatId, userId);
    }

    // Set state to awaiting name
    sessionStore.setState(chatId, 'awaiting_name');

    console.log('[Coordinator] Registration started', {
      chatId,
      state: 'awaiting_name',
    });

    return 'Добрый день! Как вас зовут?';
  }

  /**
   * Handle user's name response
   * @param chatId - Telegram chat ID
   * @param name - User's name
   * @returns Next prompt asking for profession
   */
  async handleNameResponse(chatId: number, name: string): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Handling name response', { chatId, name });

    const session = sessionStore.get(chatId);
    if (!session) {
      throw new Error('Session not found');
    }

    // Save name and update state
    sessionStore.setName(chatId, name);
    sessionStore.setState(chatId, 'awaiting_profession');

    console.log('[Coordinator] Name saved, awaiting profession', {
      chatId,
      name,
      state: 'awaiting_profession',
    });

    return 'Спасибо! Кем вы работаете?';
  }

  /**
   * Handle user's profession response and start the interview
   * @param chatId - Telegram chat ID
   * @param profession - User's profession
   * @returns Claude's introduction to the interview
   */
  async handleProfessionResponse(chatId: number, profession: string): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Handling profession response', { chatId, profession });

    const session = sessionStore.get(chatId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!session.userName) {
      throw new Error('User name not set');
    }

    try {
      // Save profession
      sessionStore.setProfession(chatId, profession);

      // Create transcript file
      const transcriptPath = await fileManager.createTranscriptFile(
        session.userName,
        profession
      );

      // Save transcript path
      sessionStore.setTranscriptPath(chatId, transcriptPath);

      console.log('[Coordinator] Transcript file created', {
        chatId,
        transcriptPath,
      });

      // Start interview with Claude
      const sessionId = `chat_${chatId}`;
      const introduction = await claudeAgent.startInterview(
        sessionId,
        session.userName,
        profession
      );

      // Save Claude's introduction to transcript
      await this.saveMessageToTranscript(chatId, {
        role: 'assistant',
        content: introduction,
        timestamp: new Date(),
      });

      // Update session state
      sessionStore.setState(chatId, 'active_interview');
      sessionStore.update(chatId, { currentBlock: 'intro' });

      console.log('[Coordinator] Interview started successfully', {
        chatId,
        state: 'active_interview',
        block: 'intro',
      });

      return introduction;
    } catch (error) {
      console.error('[Coordinator] Failed to start interview', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Process a user's message during the interview
   * @param chatId - Telegram chat ID
   * @param userMessage - User's message
   * @returns Claude's response
   */
  async processUserMessage(chatId: number, userMessage: string): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Processing user message', {
      chatId,
      messageLength: userMessage.length,
    });

    const session = sessionStore.get(chatId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (session.state !== 'active_interview') {
      throw new Error(`Invalid state for message processing: ${session.state}`);
    }

    try {
      // Save user message to transcript
      await this.saveMessageToTranscript(chatId, {
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
        userName: session.userName,
      });

      // Get response from Claude
      const sessionId = `chat_${chatId}`;
      const response = await claudeAgent.processMessage(sessionId, userMessage);

      // Save Claude's response to transcript
      await this.saveMessageToTranscript(chatId, {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      });

      // Update current block based on conversation
      const currentBlock = claudeAgent.detectCurrentBlock(sessionId);
      if (currentBlock !== session.currentBlock) {
        console.log('[Coordinator] Block transition detected', {
          chatId,
          from: session.currentBlock,
          to: currentBlock,
        });

        // Add section header to transcript
        await this.addBlockTransition(chatId, currentBlock);

        sessionStore.update(chatId, { currentBlock: currentBlock as any });
      }

      console.log('[Coordinator] Message processed successfully', {
        chatId,
        responseLength: response.length,
        currentBlock,
      });

      return response;
    } catch (error) {
      console.error('[Coordinator] Failed to process message', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * End the interview and generate analysis
   * @param chatId - Telegram chat ID
   * @returns Final thank you message with analysis
   */
  async endInterview(chatId: number): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Ending interview', { chatId });

    const session = sessionStore.get(chatId);
    if (!session) {
      throw new Error('Session not found');
    }

    try {
      const sessionId = `chat_${chatId}`;

      // Get analysis from Claude
      const analysis = await claudeAgent.endInterview(sessionId);

      // Add analysis to transcript
      await fileManager.addAnalysisToTranscript(session.transcriptPath, analysis);

      // Update session state
      sessionStore.setState(chatId, 'completed');

      console.log('[Coordinator] Interview ended successfully', {
        chatId,
        transcriptPath: session.transcriptPath,
        messageCount: session.messageHistory.length,
      });

      // Build final message
      const finalMessage = `Большое спасибо за ваше время и искренность! Ваш опыт действительно ценен для нашего исследования.

Интервью завершено и сохранено.`;

      return finalMessage;
    } catch (error) {
      console.error('[Coordinator] Failed to end interview', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get the current interview status
   * @param chatId - Telegram chat ID
   * @returns Status information
   */
  getInterviewStatus(chatId: number): {
    active: boolean;
    state: string;
    currentBlock?: string;
    messageCount?: number;
    duration?: string;
  } {
    const session = sessionStore.get(chatId);

    if (!session) {
      return {
        active: false,
        state: 'no_session',
      };
    }

    const duration = this.calculateDuration(session.startTime, new Date());

    return {
      active: session.state === 'active_interview',
      state: session.state,
      currentBlock: session.currentBlock,
      messageCount: session.messageHistory.length,
      duration,
    };
  }

  /**
   * Get conversation history for a session
   * @param chatId - Telegram chat ID
   * @returns Array of conversation messages
   */
  getConversationHistory(chatId: number): ConversationMessage[] {
    const sessionId = `chat_${chatId}`;
    return claudeAgent.getConversationHistory(sessionId);
  }

  /**
   * Cancel an active interview
   * @param chatId - Telegram chat ID
   * @returns Cancellation message
   */
  async cancelInterview(chatId: number): Promise<string> {
    this.ensureInitialized();

    console.log('[Coordinator] Cancelling interview', { chatId });

    const session = sessionStore.get(chatId);
    if (!session) {
      return 'У вас нет активного интервью.';
    }

    try {
      // If there's a transcript, add cancellation note
      if (session.transcriptPath) {
        await fileManager.addAnalysisToTranscript(
          session.transcriptPath,
          'Интервью было прервано пользователем.'
        );
      }

      // Clear Claude session
      const sessionId = `chat_${chatId}`;
      claudeAgent.clearSession(sessionId);

      // Remove session
      sessionStore.remove(chatId);

      console.log('[Coordinator] Interview cancelled', { chatId });

      return 'Интервью прервано. Спасибо за ваше время!';
    } catch (error) {
      console.error('[Coordinator] Failed to cancel interview', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Save a message to the transcript file
   * @private
   */
  private async saveMessageToTranscript(
    chatId: number,
    message: ConversationMessage
  ): Promise<void> {
    const session = sessionStore.get(chatId);
    if (!session || !session.transcriptPath) {
      console.warn('[Coordinator] Cannot save to transcript: no path', { chatId });
      return;
    }

    try {
      await fileManager.appendToTranscript(session.transcriptPath, message);

      // Also add to session's message history
      session.messageHistory.push(message);

      console.log('[Coordinator] Message saved to transcript', {
        chatId,
        role: message.role,
        transcriptPath: session.transcriptPath,
      });
    } catch (error) {
      console.error('[Coordinator] Failed to save message to transcript', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      // Don't throw - continue interview even if transcript save fails
    }
  }

  /**
   * Add a block transition header to the transcript
   * @private
   */
  private async addBlockTransition(chatId: number, newBlock: string): Promise<void> {
    const session = sessionStore.get(chatId);
    if (!session || !session.transcriptPath) {
      return;
    }

    const blockTitles: Record<string, string> = {
      intro: 'Вводная часть',
      block1: 'Блок 1: Опыт использования сервисов',
      block2: 'Блок 2: Потребности и мотивация',
      block3: 'Блок 3: Что работает хорошо',
      block4: 'Блок 4: Проблемы и боли',
      conclusion: 'Завершение',
    };

    const title = blockTitles[newBlock] || newBlock;

    try {
      await fileManager.addSectionHeader(session.transcriptPath, title);

      console.log('[Coordinator] Added block transition to transcript', {
        chatId,
        block: newBlock,
        title,
      });
    } catch (error) {
      console.error('[Coordinator] Failed to add section header', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Calculate duration between two dates
   * @private
   */
  private calculateDuration(start: Date, end: Date): string {
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;

    if (hours > 0) {
      return `${hours}ч ${mins}м`;
    }
    return `${mins}м`;
  }

  /**
   * Cleanup stale sessions
   * @param maxAgeMinutes - Maximum age for a session in minutes
   * @returns Number of sessions cleaned up
   */
  cleanupStaleSessions(maxAgeMinutes: number = 60): number {
    console.log('[Coordinator] Running stale session cleanup', { maxAgeMinutes });

    const cleanedCount = sessionStore.cleanup(maxAgeMinutes);

    // Also cleanup Claude sessions
    const activeSessions = sessionStore.getAll();
    const activeChatIds = new Set(
      Array.from(activeSessions.keys()).map(id => `chat_${id}`)
    );

    const claudeSessions = claudeAgent.getActiveSessions();
    let claudeCleanedCount = 0;

    for (const sessionId of claudeSessions) {
      if (!activeChatIds.has(sessionId)) {
        claudeAgent.clearSession(sessionId);
        claudeCleanedCount++;
      }
    }

    console.log('[Coordinator] Cleanup completed', {
      sessionStoreCleanedCount: cleanedCount,
      claudeCleanedCount,
    });

    return cleanedCount + claudeCleanedCount;
  }

  /**
   * Get overall statistics
   * @returns Statistics object
   */
  getStatistics(): {
    activeSessions: number;
    claudeSessions: number;
    claudeStats: ReturnType<typeof claudeAgent.getSessionStats>;
  } {
    return {
      activeSessions: sessionStore.getActiveCount(),
      claudeSessions: claudeAgent.getActiveSessions().length,
      claudeStats: claudeAgent.getSessionStats(),
    };
  }
}

/**
 * Export singleton instance for convenience
 */
export const interviewCoordinator = new InterviewCoordinator();
