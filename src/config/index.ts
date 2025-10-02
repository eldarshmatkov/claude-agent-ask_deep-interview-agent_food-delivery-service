import dotenv from 'dotenv';
import path from 'path';
import { BotConfig } from '../types';

// Load environment variables
dotenv.config();

/**
 * Bot Configuration
 * Loads configuration from environment variables with sensible defaults
 */
class Config {
  private readonly _config: BotConfig;

  constructor() {
    // Validate required environment variables
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!telegramBotToken) {
      throw new Error('TELEGRAM_BOT_TOKEN is required in environment variables');
    }

    if (!anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY is required in environment variables');
    }

    // Build configuration
    this._config = {
      telegramBotToken,
      anthropicApiKey,
      transcriptBasePath:
        process.env.TRANSCRIPT_BASE_PATH || './agents/deep-interview',
      sessionTimeoutMinutes: parseInt(
        process.env.SESSION_TIMEOUT_MINUTES || '60',
        10
      ),
      pollingInterval: parseInt(process.env.BOT_POLLING_INTERVAL || '1000', 10),
      maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '4096', 10),
      logLevel: process.env.LOG_LEVEL || 'info',
    };

    // Ensure transcript directory exists
    this.ensureTranscriptDirectory();

    console.log('[Config] Configuration loaded successfully', {
      transcriptBasePath: this._config.transcriptBasePath,
      sessionTimeoutMinutes: this._config.sessionTimeoutMinutes,
      pollingInterval: this._config.pollingInterval,
      maxMessageLength: this._config.maxMessageLength,
      logLevel: this._config.logLevel,
    });
  }

  /**
   * Ensure transcript directory exists
   */
  private ensureTranscriptDirectory(): void {
    const fs = require('fs');
    const transcriptPath = path.resolve(this._config.transcriptBasePath);

    if (!fs.existsSync(transcriptPath)) {
      fs.mkdirSync(transcriptPath, { recursive: true });
      console.log('[Config] Created transcript directory:', transcriptPath);
    }
  }

  /**
   * Get the full configuration object
   */
  get config(): Readonly<BotConfig> {
    return Object.freeze({ ...this._config });
  }

  /**
   * Get Telegram bot token
   */
  get telegramBotToken(): string {
    return this._config.telegramBotToken;
  }

  /**
   * Get Anthropic API key
   */
  get anthropicApiKey(): string {
    return this._config.anthropicApiKey;
  }

  /**
   * Get transcript base path
   */
  get transcriptBasePath(): string {
    return this._config.transcriptBasePath;
  }

  /**
   * Get session timeout in minutes
   */
  get sessionTimeoutMinutes(): number {
    return this._config.sessionTimeoutMinutes;
  }

  /**
   * Get polling interval in milliseconds
   */
  get pollingInterval(): number {
    return this._config.pollingInterval;
  }

  /**
   * Get max message length
   */
  get maxMessageLength(): number {
    return this._config.maxMessageLength;
  }

  /**
   * Get log level
   */
  get logLevel(): string {
    return this._config.logLevel;
  }

  /**
   * Bot commands configuration
   */
  get botCommands() {
    return {
      start: {
        command: 'start',
        description: 'Начать новое интервью',
      },
      interview: {
        command: 'interview',
        description: 'Начать новое интервью (алиас для /start)',
      },
      stop: {
        command: 'stop',
        description: 'Завершить текущее интервью',
      },
      status: {
        command: 'status',
        description: 'Показать статус текущего интервью',
      },
      help: {
        command: 'help',
        description: 'Показать доступные команды и помощь',
      },
    };
  }

  /**
   * Get all command descriptions for Telegram menu
   */
  get telegramCommandList() {
    return Object.values(this.botCommands).map(cmd => ({
      command: cmd.command,
      description: cmd.description,
    }));
  }
}

// Export singleton instance
export const config = new Config();

// Also export the class for testing
export { Config };
