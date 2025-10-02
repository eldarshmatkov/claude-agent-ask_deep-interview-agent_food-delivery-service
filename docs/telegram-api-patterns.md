# Telegram API Integration Patterns

## Overview

This document outlines the key patterns and best practices used in the Telegram bot implementation.

## Pattern 1: Message Routing Based on Session State

### Problem
Different user messages need different handling depending on the conversation state.

### Solution
Use a centralized message router that checks session state:

```typescript
async function handleUserMessage(msg: TelegramBot.Message): Promise<void> {
  const chatId = msg.chat.id;
  const text = msg.text;

  // Get current session
  const session = sessionStore.get(chatId);

  if (!session) {
    await bot.sendMessage(chatId, 'Please use /start');
    return;
  }

  // Route based on state
  switch (session.state) {
    case 'awaiting_name':
      await handleNameInput(chatId, text);
      break;

    case 'awaiting_profession':
      await handleProfessionInput(chatId, text);
      break;

    case 'active_interview':
      await handleInterviewMessage(chatId, text);
      break;

    case 'completed':
      await bot.sendMessage(chatId, 'Interview complete. Use /start for new interview.');
      break;
  }
}
```

### Benefits
- Clear separation of concerns
- Easy to add new states
- Prevents invalid state transitions
- Centralized error handling

## Pattern 2: Typing Indicators for Better UX

### Problem
Users don't know if bot is processing their message or frozen.

### Solution
Show typing indicator while processing:

```typescript
async function processMessage(chatId: number, message: string): Promise<void> {
  // Show typing indicator
  await bot.sendChatAction(chatId, 'typing');

  // Process message (may take time)
  const response = await coordinator.processUserMessage(chatId, message);

  // Send response
  await bot.sendMessage(chatId, response);
}
```

### Advanced: Multiple Chunks
```typescript
async function sendMultipleMessages(chatId: number, messages: string[]): Promise<void> {
  for (let i = 0; i < messages.length; i++) {
    await bot.sendMessage(chatId, messages[i]);

    if (i < messages.length - 1) {
      // Wait between messages
      await delay(500);

      // Show typing for next message
      await bot.sendChatAction(chatId, 'typing');
    }
  }
}
```

### Benefits
- Better user experience
- Indicates bot is active
- Natural conversation flow
- Prevents user frustration

## Pattern 3: Long Message Splitting

### Problem
Telegram has a 4096 character limit per message.

### Solution
Intelligent message splitting that preserves context:

```typescript
async function sendLongMessage(chatId: number, text: string): Promise<void> {
  const maxLength = 4096;

  // Short enough? Send directly
  if (text.length <= maxLength) {
    await bot.sendMessage(chatId, text);
    return;
  }

  // Split by paragraphs first (preserves formatting)
  const paragraphs = text.split('\n\n');
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    // Can we add this paragraph?
    if ((currentChunk + paragraph).length <= maxLength - 10) {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    } else {
      // Save current chunk
      if (currentChunk) {
        chunks.push(currentChunk);
      }

      // Paragraph too long? Split by sentences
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

        currentChunk = sentenceChunk;
      } else {
        currentChunk = paragraph;
      }
    }
  }

  // Add final chunk
  if (currentChunk) {
    chunks.push(currentChunk);
  }

  // Send all chunks with delays
  for (let i = 0; i < chunks.length; i++) {
    await bot.sendMessage(chatId, chunks[i]);

    if (i < chunks.length - 1) {
      await delay(500);
      await bot.sendChatAction(chatId, 'typing');
    }
  }
}
```

### Benefits
- Preserves paragraph structure
- Falls back to sentence splitting
- Maintains conversation flow
- No character loss

## Pattern 4: Command Registration and Handling

### Problem
Need to handle multiple commands with consistent patterns.

### Solution
Use regex patterns with onText and centralized handlers:

```typescript
// Command registration
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;

  if (!userId) {
    console.warn('No user ID found');
    return;
  }

  await handleStartCommand(bot, chatId, userId);
});

bot.onText(/\/stop/, async (msg) => {
  const chatId = msg.chat.id;
  await handleStopCommand(bot, chatId);
});

// General message handler
bot.on('message', async (msg) => {
  // Skip commands
  if (msg.text?.startsWith('/')) {
    // Check if unknown command
    const knownCommands = ['/start', '/stop', '/status', '/help'];
    const command = msg.text.split(' ')[0];

    if (!knownCommands.includes(command)) {
      await handleUnknownCommand(bot, msg.chat.id, command);
    }

    return;
  }

  // Handle regular message
  await handleUserMessage(msg);
});
```

### Set up command menu
```typescript
async function setupBotCommands(bot: TelegramBot): Promise<void> {
  const commands = [
    { command: 'start', description: 'Начать новое интервью' },
    { command: 'stop', description: 'Завершить интервью' },
    { command: 'status', description: 'Показать статус' },
    { command: 'help', description: 'Помощь' },
  ];

  await bot.setMyCommands(commands);
}
```

### Benefits
- Commands appear in Telegram menu
- Clear command-to-handler mapping
- Unknown command detection
- Consistent error handling

## Pattern 5: Error Handling and Recovery

### Problem
Errors can break the conversation flow.

### Solution
Graceful error handling with user notifications:

```typescript
async function processWithRecovery(
  chatId: number,
  action: () => Promise<string>
): Promise<void> {
  try {
    // Show typing
    await bot.sendChatAction(chatId, 'typing');

    // Execute action
    const response = await action();

    // Send response
    await bot.sendMessage(chatId, response);

  } catch (error) {
    console.error('Error processing message:', {
      chatId,
      error: error instanceof Error ? error.message : String(error)
    });

    // Send user-friendly error
    await bot.sendMessage(
      chatId,
      'Извините, произошла техническая ошибка. ' +
      'Давайте продолжим - пожалуйста, повторите ваш последний ответ.'
    );
  }
}

// Usage
await processWithRecovery(chatId, async () => {
  return await coordinator.processUserMessage(chatId, message);
});
```

### Specific error types
```typescript
catch (error) {
  if (error instanceof Error) {
    // Session not found
    if (error.message.includes('Session not found')) {
      await bot.sendMessage(chatId, 'Используйте /start для начала интервью.');
    }

    // API error
    else if (error.message.includes('API')) {
      await bot.sendMessage(chatId, 'Проблема с сервером. Попробуйте снова.');
    }

    // Generic error
    else {
      await bot.sendMessage(chatId, 'Произошла ошибка. Попробуйте /help.');
    }
  }
}
```

### Benefits
- Prevents conversation breakage
- User knows what happened
- Logs for debugging
- Graceful degradation

## Pattern 6: Concurrent User Support

### Problem
Multiple users messaging bot simultaneously.

### Solution
Session isolation with Map-based storage:

```typescript
// Session store (in-memory)
class SessionStore {
  private sessions = new Map<number, InterviewSession>();

  create(chatId: number, userId: number): InterviewSession {
    const session: InterviewSession = {
      chatId,
      userId,
      userName: '',
      profession: '',
      startTime: new Date(),
      currentBlock: 'intro',
      transcriptPath: '',
      messageHistory: [],
      state: 'idle'
    };

    this.sessions.set(chatId, session);
    return session;
  }

  get(chatId: number): InterviewSession | undefined {
    return this.sessions.get(chatId);
  }

  update(chatId: number, updates: Partial<InterviewSession>): void {
    const session = this.sessions.get(chatId);
    if (session) {
      Object.assign(session, updates);
    }
  }

  remove(chatId: number): void {
    this.sessions.delete(chatId);
  }
}
```

### Message handler (handles concurrency automatically)
```typescript
bot.on('message', async (msg) => {
  // Each message is handled independently
  // Node.js event loop manages concurrency
  // No blocking operations

  const chatId = msg.chat.id;
  const session = sessionStore.get(chatId); // Isolated per chat

  // Process independently
  await handleMessage(chatId, msg.text);
});
```

### Benefits
- Each user has isolated session
- No interference between users
- Natural concurrency via event loop
- Scales to hundreds of users

## Pattern 7: Session Cleanup

### Problem
Old sessions accumulate in memory.

### Solution
Periodic cleanup job:

```typescript
class SessionStore {
  cleanup(maxAgeMinutes: number): number {
    const now = new Date();
    let cleanedCount = 0;

    for (const [chatId, session] of this.sessions.entries()) {
      const ageMinutes = (now.getTime() - session.startTime.getTime()) / (1000 * 60);

      if (ageMinutes > maxAgeMinutes) {
        this.sessions.delete(chatId);
        cleanedCount++;

        console.log('Cleaned up stale session', {
          chatId,
          ageMinutes: ageMinutes.toFixed(2)
        });
      }
    }

    return cleanedCount;
  }
}

// Start cleanup job
function startCleanupJob(intervalMinutes: number = 60): void {
  setInterval(() => {
    const cleanedCount = sessionStore.cleanup(60);
    console.log(`Cleanup completed: ${cleanedCount} sessions removed`);
  }, intervalMinutes * 60 * 1000);
}
```

### Benefits
- Prevents memory leaks
- Automatic cleanup
- Configurable timing
- Logs cleanup activity

## Pattern 8: Graceful Shutdown

### Problem
Bot needs to shut down cleanly without losing data.

### Solution
Signal handlers with cleanup:

```typescript
async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}, shutting down...`);

  try {
    // Stop accepting new messages
    await bot.stopPolling();

    // Wait for in-flight operations
    await delay(1000);

    // Final cleanup
    const cleanedCount = sessionStore.cleanup(0); // Clean all
    console.log(`Cleaned ${cleanedCount} sessions`);

    // Exit cleanly
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
}

// Register signal handlers
process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl+C
process.on('SIGTERM', () => shutdown('SIGTERM')); // Docker stop

// Handle errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection:', reason);
  shutdown('unhandledRejection');
});
```

### Benefits
- Clean shutdown
- No data loss
- Proper resource cleanup
- Good citizen in containers

## Pattern 9: Logging Strategy

### Problem
Need visibility into bot operations for debugging.

### Solution
Structured logging with context:

```typescript
// Info level
console.log('[Component] Action completed', {
  chatId,
  parameter1: value1,
  parameter2: value2
});

// Warning level
console.warn('[Component] Non-critical issue', {
  chatId,
  issue: description
});

// Error level
console.error('[Component] Operation failed', {
  chatId,
  error: error instanceof Error ? error.message : String(error),
  stack: error instanceof Error ? error.stack : undefined
});
```

### Log format
```
[Component] Description { context }

Examples:
[TelegramBot] Message processed { chatId: 12345, responseLength: 245 }
[Coordinator] Interview started { chatId: 12345, state: 'active_interview' }
[Commands] /start command received { chatId: 12345, userId: 67890 }
```

### Benefits
- Easy to parse
- Searchable by component
- Context for debugging
- Performance monitoring

## Pattern 10: Configuration Management

### Problem
Different environments need different configs.

### Solution
Environment-based configuration with validation:

```typescript
import dotenv from 'dotenv';

dotenv.config();

class Config {
  private readonly _config: BotConfig;

  constructor() {
    // Validate required vars
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN required');
    }

    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY required');
    }

    // Build config with defaults
    this._config = {
      telegramBotToken: token,
      anthropicApiKey: apiKey,
      sessionTimeoutMinutes: parseInt(
        process.env.SESSION_TIMEOUT_MINUTES || '60',
        10
      ),
      pollingInterval: parseInt(
        process.env.BOT_POLLING_INTERVAL || '1000',
        10
      ),
      maxMessageLength: parseInt(
        process.env.MAX_MESSAGE_LENGTH || '4096',
        10
      ),
    };
  }

  get config(): Readonly<BotConfig> {
    return Object.freeze({ ...this._config });
  }
}

// Export singleton
export const config = new Config();
```

### Environment file (.env)
```bash
# Required
TELEGRAM_BOT_TOKEN=your_token_here
ANTHROPIC_API_KEY=your_key_here

# Optional with defaults
SESSION_TIMEOUT_MINUTES=60
BOT_POLLING_INTERVAL=1000
MAX_MESSAGE_LENGTH=4096
```

### Benefits
- Environment-specific configs
- Validation on startup
- Type-safe access
- Fail-fast on misconfiguration

## Best Practices Summary

1. **State Management**: Use session state to route messages appropriately
2. **UX Indicators**: Show typing indicators while processing
3. **Message Length**: Split long messages intelligently
4. **Commands**: Use regex patterns and centralized handlers
5. **Errors**: Handle gracefully with user-friendly messages
6. **Concurrency**: Isolate sessions per chat ID
7. **Cleanup**: Run periodic cleanup jobs
8. **Shutdown**: Handle signals for graceful shutdown
9. **Logging**: Use structured logging with context
10. **Config**: Validate configuration on startup

## Common Pitfalls to Avoid

1. ❌ **Blocking operations in handlers** → Use async/await
2. ❌ **No typing indicators** → Users think bot is frozen
3. ❌ **No message splitting** → Messages truncated
4. ❌ **Shared state between users** → Use isolated sessions
5. ❌ **No error handling** → Bot crashes on errors
6. ❌ **No cleanup** → Memory leaks
7. ❌ **No logging** → Can't debug issues
8. ❌ **Hard-coded config** → Can't change without code changes
9. ❌ **No graceful shutdown** → Data loss on restart
10. ❌ **No rate limiting** → Telegram API bans

## Performance Tips

1. **Use polling interval wisely** - Don't poll too frequently
2. **Add delays between chunks** - Avoid rate limits
3. **Clean up stale sessions** - Prevent memory growth
4. **Use async operations** - Don't block event loop
5. **Log judiciously** - Too much logging impacts performance

## Security Considerations

1. **Environment variables** - Never commit API keys
2. **Input validation** - Sanitize all user input
3. **Session isolation** - No cross-user data access
4. **Error messages** - Don't expose internal details
5. **Rate limiting** - Prevent abuse

## Conclusion

These patterns provide a solid foundation for building reliable, user-friendly Telegram bots. They handle the common challenges of:
- State management
- Error recovery
- Message formatting
- Concurrent users
- Resource management

Follow these patterns to build bots that are:
- Robust and reliable
- User-friendly
- Scalable
- Maintainable
- Production-ready
