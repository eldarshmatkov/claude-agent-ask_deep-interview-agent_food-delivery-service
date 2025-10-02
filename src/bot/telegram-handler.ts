import TelegramBot from 'node-telegram-bot-api';
import { config } from '../config';
import { interviewCoordinator } from '../interview';
import { sessionStore } from '../storage/session-store';
import {
  handleStartCommand,
  handleInterviewCommand,
  handleStopCommand,
  handleStatusCommand,
  handleHelpCommand,
  handleUnknownCommand,
  setupBotCommands,
} from './commands';

/**
 * TelegramBotHandler - Main handler for Telegram bot interactions
 *
 * Responsibilities:
 * - Initialize bot with token from config
 * - Set up message and command listeners
 * - Route messages based on session state
 * - Integrate with InterviewCoordinator
 * - Handle typing indicators for better UX
 * - Error handling and user notifications
 * - Support for long messages (split if > 4096 chars)
 */
export class TelegramBotHandler {
  private bot: TelegramBot;
  private initialized: boolean = false;

  constructor() {
    console.log('[TelegramBot] Creating Telegram Bot Handler...');

    // Initialize bot with polling
    this.bot = new TelegramBot(config.telegramBotToken, {
      polling: {
        interval: config.pollingInterval,
        autoStart: false, // We'll start manually after setup
      },
    });

    console.log('[TelegramBot] Bot instance created');
  }

  /**
   * Initialize the bot and set up all listeners
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      console.warn('[TelegramBot] Already initialized, skipping...');
      return;
    }

    try {
      console.log('[TelegramBot] Initializing...');

      // Initialize interview coordinator
      await interviewCoordinator.initialize();

      // Set up command listeners
      this.setupCommandListeners();

      // Set up message listener
      this.setupMessageListener();

      // Set up error handlers
      this.setupErrorHandlers();

      // Set up bot commands menu
      await setupBotCommands(this.bot);

      // Start polling
      await this.bot.startPolling();

      this.initialized = true;

      console.log('[TelegramBot] Successfully initialized and started polling');

      // Get bot info
      const botInfo = await this.bot.getMe();
      console.log('[TelegramBot] Bot info:', {
        id: botInfo.id,
        username: botInfo.username,
        firstName: botInfo.first_name,
      });
    } catch (error) {
      console.error('[TelegramBot] Initialization failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(
        `Failed to initialize TelegramBotHandler: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Set up command listeners
   * @private
   */
  private setupCommandListeners(): void {
    console.log('[TelegramBot] Setting up command listeners...');

    // /start command
    this.bot.onText(/\/start/, async msg => {
      const chatId = msg.chat.id;
      const userId = msg.from?.id;

      if (!userId) {
        console.warn('[TelegramBot] /start: No user ID found');
        return;
      }

      await handleStartCommand(this.bot, chatId, userId);
    });

    // /interview command (alias for /start)
    this.bot.onText(/\/interview/, async msg => {
      const chatId = msg.chat.id;
      const userId = msg.from?.id;

      if (!userId) {
        console.warn('[TelegramBot] /interview: No user ID found');
        return;
      }

      await handleInterviewCommand(this.bot, chatId, userId);
    });

    // /stop command
    this.bot.onText(/\/stop/, async msg => {
      const chatId = msg.chat.id;
      await handleStopCommand(this.bot, chatId);
    });

    // /status command
    this.bot.onText(/\/status/, async msg => {
      const chatId = msg.chat.id;
      await handleStatusCommand(this.bot, chatId);
    });

    // /help command
    this.bot.onText(/\/help/, async msg => {
      const chatId = msg.chat.id;
      await handleHelpCommand(this.bot, chatId);
    });

    console.log('[TelegramBot] Command listeners set up');
  }

  /**
   * Set up message listener for regular messages (non-commands)
   * @private
   */
  private setupMessageListener(): void {
    console.log('[TelegramBot] Setting up message listener...');

    this.bot.on('message', async msg => {
      // Skip if it's a command (starts with /)
      if (msg.text?.startsWith('/')) {
        // Check if it's an unknown command
        const knownCommands = ['/start', '/interview', '/stop', '/status', '/help'];
        const command = msg.text.split(' ')[0];

        if (!knownCommands.includes(command)) {
          await handleUnknownCommand(this.bot, msg.chat.id, command);
        }

        return;
      }

      // Handle regular messages
      await this.handleUserMessage(msg);
    });

    console.log('[TelegramBot] Message listener set up');
  }

  /**
   * Handle user messages based on session state
   * @private
   */
  private async handleUserMessage(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    const text = msg.text;

    if (!userId || !text) {
      console.warn('[TelegramBot] Message missing user ID or text', { chatId });
      return;
    }

    console.log('[TelegramBot] Processing user message', {
      chatId,
      userId,
      messageLength: text.length,
    });

    try {
      // Get session
      const session = sessionStore.get(chatId);

      if (!session) {
        // No session - prompt user to start
        await this.bot.sendMessage(
          chatId,
          'Пожалуйста, используйте /start чтобы начать интервью.'
        );
        return;
      }

      // Route based on state
      switch (session.state) {
        case 'awaiting_name':
          await this.handleNameInput(chatId, text);
          break;

        case 'awaiting_profession':
          await this.handleProfessionInput(chatId, text);
          break;

        case 'active_interview':
          await this.handleInterviewMessage(chatId, text);
          break;

        case 'completed':
          await this.bot.sendMessage(
            chatId,
            'Интервью завершено. Используйте /start для начала нового интервью.'
          );
          break;

        default:
          console.warn('[TelegramBot] Unknown session state', {
            chatId,
            state: session.state,
          });
          await this.bot.sendMessage(
            chatId,
            'Произошла ошибка. Используйте /start для начала нового интервью.'
          );
      }
    } catch (error) {
      console.error('[TelegramBot] Error handling user message', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });

      await this.sendErrorMessage(
        chatId,
        'Извините, произошла ошибка при обработке вашего сообщения. Пожалуйста, попробуйте снова.'
      );
    }
  }

  /**
   * Handle name input during registration
   * @private
   */
  private async handleNameInput(chatId: number, name: string): Promise<void> {
    console.log('[TelegramBot] Handling name input', { chatId, name });

    try {
      // Send typing indicator
      await this.bot.sendChatAction(chatId, 'typing');

      // Process name with coordinator
      const response = await interviewCoordinator.handleNameResponse(chatId, name);

      await this.bot.sendMessage(chatId, response);

      console.log('[TelegramBot] Name input processed', { chatId });
    } catch (error) {
      console.error('[TelegramBot] Error handling name input', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Handle profession input during registration
   * @private
   */
  private async handleProfessionInput(
    chatId: number,
    profession: string
  ): Promise<void> {
    console.log('[TelegramBot] Handling profession input', { chatId, profession });

    try {
      // Send typing indicator
      await this.bot.sendChatAction(chatId, 'typing');

      // Process profession with coordinator (this starts the interview)
      const response = await interviewCoordinator.handleProfessionResponse(
        chatId,
        profession
      );

      // Split response if too long
      await this.sendLongMessage(chatId, response);

      console.log('[TelegramBot] Profession input processed, interview started', {
        chatId,
      });
    } catch (error) {
      console.error('[TelegramBot] Error handling profession input', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Handle message during active interview
   * @private
   */
  private async handleInterviewMessage(chatId: number, message: string): Promise<void> {
    console.log('[TelegramBot] Handling interview message', {
      chatId,
      messageLength: message.length,
    });

    try {
      // Send typing indicator
      await this.bot.sendChatAction(chatId, 'typing');

      // Process message with coordinator
      const response = await interviewCoordinator.processUserMessage(chatId, message);

      // Split response if too long
      await this.sendLongMessage(chatId, response);

      console.log('[TelegramBot] Interview message processed', { chatId });
    } catch (error) {
      console.error('[TelegramBot] Error handling interview message', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });

      // Send recovery message
      await this.sendErrorMessage(
        chatId,
        'Извините, произошла техническая ошибка. Давайте продолжим интервью - пожалуйста, повторите ваш последний ответ.'
      );
    }
  }

  /**
   * Send a long message, splitting it if it exceeds Telegram's limit
   * @private
   */
  private async sendLongMessage(chatId: number, text: string): Promise<void> {
    const maxLength = config.maxMessageLength;

    if (text.length <= maxLength) {
      await this.bot.sendMessage(chatId, text);
      return;
    }

    console.log('[TelegramBot] Splitting long message', {
      chatId,
      totalLength: text.length,
      maxLength,
    });

    // Split by paragraphs first
    const paragraphs = text.split('\n\n');
    let currentChunk = '';
    const chunks: string[] = [];

    for (const paragraph of paragraphs) {
      if ((currentChunk + paragraph).length <= maxLength - 10) {
        // -10 for safety margin
        currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk);
        }

        // If paragraph itself is too long, split by sentences
        if (paragraph.length > maxLength - 10) {
          const sentences = paragraph.split('. ');
          let sentenceChunk = '';

          for (const sentence of sentences) {
            if ((sentenceChunk + sentence).length <= maxLength - 10) {
              sentenceChunk += (sentenceChunk ? '. ' : '') + sentence;
            } else {
              if (sentenceChunk) {
                chunks.push(sentenceChunk);
              }
              sentenceChunk = sentence;
            }
          }

          if (sentenceChunk) {
            currentChunk = sentenceChunk;
          } else {
            currentChunk = '';
          }
        } else {
          currentChunk = paragraph;
        }
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk);
    }

    // Send chunks with small delays
    for (let i = 0; i < chunks.length; i++) {
      await this.bot.sendMessage(chatId, chunks[i]);

      // Add small delay between chunks to avoid rate limiting
      if (i < chunks.length - 1) {
        await this.delay(500);
        // Show typing indicator for next chunk
        await this.bot.sendChatAction(chatId, 'typing');
      }
    }

    console.log('[TelegramBot] Long message sent in chunks', {
      chatId,
      chunkCount: chunks.length,
    });
  }

  /**
   * Send an error message to the user
   * @private
   */
  private async sendErrorMessage(chatId: number, message: string): Promise<void> {
    try {
      await this.bot.sendMessage(chatId, message);
    } catch (error) {
      console.error('[TelegramBot] Failed to send error message', {
        chatId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Set up error handlers for the bot
   * @private
   */
  private setupErrorHandlers(): void {
    console.log('[TelegramBot] Setting up error handlers...');

    this.bot.on('polling_error', error => {
      console.error('[TelegramBot] Polling error:', {
        error: error instanceof Error ? error.message : String(error),
      });
    });

    this.bot.on('error', error => {
      console.error('[TelegramBot] Bot error:', {
        error: error instanceof Error ? error.message : String(error),
      });
    });

    console.log('[TelegramBot] Error handlers set up');
  }

  /**
   * Utility: Delay execution
   * @private
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Stop the bot gracefully
   */
  async stop(): Promise<void> {
    console.log('[TelegramBot] Stopping bot...');

    try {
      await this.bot.stopPolling();
      this.initialized = false;
      console.log('[TelegramBot] Bot stopped successfully');
    } catch (error) {
      console.error('[TelegramBot] Error stopping bot', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get bot instance (for testing or advanced usage)
   */
  getBotInstance(): TelegramBot {
    return this.bot;
  }

  /**
   * Check if bot is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Start cleanup job for stale sessions
   * Runs every hour by default
   */
  startCleanupJob(intervalMinutes: number = 60): void {
    console.log('[TelegramBot] Starting cleanup job', { intervalMinutes });

    const intervalMs = intervalMinutes * 60 * 1000;

    setInterval(() => {
      console.log('[TelegramBot] Running scheduled cleanup...');

      try {
        const cleanedCount = interviewCoordinator.cleanupStaleSessions(
          config.sessionTimeoutMinutes
        );

        console.log('[TelegramBot] Cleanup completed', { cleanedCount });
      } catch (error) {
        console.error('[TelegramBot] Cleanup failed', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }, intervalMs);

    console.log('[TelegramBot] Cleanup job scheduled', {
      intervalMs,
      intervalMinutes,
    });
  }
}

/**
 * Export singleton instance
 */
export const telegramBot = new TelegramBotHandler();
