/**
 * Bot Module - Telegram Bot Integration
 *
 * This module provides a complete Telegram bot integration for conducting
 * professional deep interviews via Telegram.
 *
 * Main Components:
 * - TelegramBotHandler: Main bot handler with message routing and state management
 * - Commands: All bot command implementations
 * - Singleton bot instance for easy access
 *
 * Usage:
 * ```typescript
 * import { telegramBot } from './bot';
 *
 * // Initialize and start the bot
 * await telegramBot.initialize();
 *
 * // Start cleanup job (optional)
 * telegramBot.startCleanupJob(60); // Run every 60 minutes
 *
 * // Stop the bot (for graceful shutdown)
 * await telegramBot.stop();
 * ```
 */

export { TelegramBotHandler, telegramBot } from './telegram-handler';
export {
  handleStartCommand,
  handleInterviewCommand,
  handleStopCommand,
  handleStatusCommand,
  handleHelpCommand,
  handleUnknownCommand,
  setupBotCommands,
} from './commands';
