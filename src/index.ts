/**
 * Main Entry Point - Telegram Interview Bot
 *
 * This file initializes and starts the Telegram bot for conducting
 * professional deep interviews about food delivery services.
 */

import { telegramBot } from './bot';
import { config } from './config';

/**
 * Main function to start the bot
 */
async function main(): Promise<void> {
  console.log('='.repeat(60));
  console.log('Telegram Deep Interview Bot');
  console.log('='.repeat(60));

  try {
    // Initialize the bot
    console.log('\n[Main] Initializing bot...');
    await telegramBot.initialize();

    // Start cleanup job (runs every hour)
    console.log('[Main] Starting cleanup job...');
    telegramBot.startCleanupJob(60);

    console.log('\n[Main] Bot started successfully!');
    console.log('[Main] Waiting for messages...\n');
    console.log('='.repeat(60));
    console.log('Configuration:');
    console.log('  - Session Timeout:', config.sessionTimeoutMinutes, 'minutes');
    console.log('  - Polling Interval:', config.pollingInterval, 'ms');
    console.log('  - Max Message Length:', config.maxMessageLength, 'chars');
    console.log('  - Transcript Path:', config.transcriptBasePath);
    console.log('='.repeat(60));
    console.log('\nPress Ctrl+C to stop the bot\n');
  } catch (error) {
    console.error('\n[Main] Failed to start bot:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
async function shutdown(signal: string): Promise<void> {
  console.log(`\n\n[Main] Received ${signal}, shutting down gracefully...`);

  try {
    await telegramBot.stop();
    console.log('[Main] Bot stopped successfully');
    process.exit(0);
  } catch (error) {
    console.error('[Main] Error during shutdown:', error);
    process.exit(1);
  }
}

// Handle shutdown signals
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', error => {
  console.error('[Main] Uncaught exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Main] Unhandled rejection at:', promise, 'reason:', reason);
  shutdown('unhandledRejection');
});

// Start the bot
main();
