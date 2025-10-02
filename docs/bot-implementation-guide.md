# Telegram Interview Bot - Implementation Guide

## Overview

This guide documents the Telegram bot implementation for conducting professional deep interviews about food delivery services using the Claude Agent SDK.

## Architecture

The bot implementation follows a clean, modular architecture with clear separation of concerns:

```
src/
├── config/
│   └── index.ts              # Configuration management
├── bot/
│   ├── telegram-handler.ts   # Main bot handler
│   ├── commands.ts            # Command implementations
│   └── index.ts               # Module exports
├── interview/
│   ├── claude-agent.ts        # Claude SDK integration
│   ├── coordinator.ts         # Interview orchestration
│   └── index.ts               # Module exports
├── storage/
│   ├── session-store.ts       # Session management
│   ├── file-manager.ts        # Transcript management
│   └── index.ts               # Module exports
├── types/
│   └── index.ts               # TypeScript interfaces
└── index.ts                   # Main entry point
```

## Components

### 1. Configuration (`src/config/index.ts`)

**Purpose**: Centralized configuration management with environment variable loading.

**Features**:
- Loads configuration from `.env` file
- Validates required environment variables
- Provides type-safe access to config values
- Creates transcript directory automatically
- Defines bot commands

**Key Methods**:
```typescript
config.telegramBotToken        // Telegram bot token
config.anthropicApiKey         // Claude API key
config.transcriptBasePath      // Path for transcript files
config.sessionTimeoutMinutes   // Session timeout
config.pollingInterval         // Polling interval
config.maxMessageLength        // Max message length (4096)
config.botCommands             // Command definitions
config.telegramCommandList     // Commands for Telegram menu
```

**Environment Variables Required**:
```bash
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

### 2. Commands (`src/bot/commands.ts`)

**Purpose**: Implementation of all bot commands.

**Commands Implemented**:

#### `/start`
- Initializes conversation
- Asks for user's name
- Begins registration process

#### `/interview`
- Alias for `/start`
- Starts new interview

#### `/stop`
- Gracefully ends current interview
- Saves progress
- Generates final analysis

#### `/status`
- Shows current interview progress
- Displays which block is active
- Shows elapsed time and message count

#### `/help`
- Displays available commands
- Explains interview process
- Provides usage tips

**Features**:
- All commands handle errors gracefully
- User-friendly error messages in Russian
- Comprehensive logging
- Typing indicators for better UX

### 3. Telegram Handler (`src/bot/telegram-handler.ts`)

**Purpose**: Main bot handler with message routing and state management.

**Key Features**:

#### Message Routing
Routes messages based on session state:
- `awaiting_name` → Handle name input
- `awaiting_profession` → Handle profession input
- `active_interview` → Process interview message
- `completed` → Inform user interview is done

#### Typing Indicators
Shows typing indicator while processing:
```typescript
await bot.sendChatAction(chatId, 'typing');
```

#### Long Message Handling
Automatically splits messages exceeding Telegram's 4096 character limit:
- Splits by paragraphs first
- Falls back to sentence splitting if needed
- Adds small delays between chunks
- Shows typing indicator between chunks

**Algorithm**:
```
1. Check if message > 4096 chars
2. Split by paragraphs (\n\n)
3. If paragraph > limit, split by sentences
4. Send chunks with 500ms delays
5. Show typing indicator between chunks
```

#### Error Handling
- Catches all errors gracefully
- Logs errors with context
- Sends user-friendly error messages
- Continues interview after errors

#### Concurrent Users
- Supports multiple simultaneous interviews
- Each user has isolated session
- State managed per chat ID

#### Cleanup Job
Automatically cleans up stale sessions:
```typescript
telegramBot.startCleanupJob(60); // Run every 60 minutes
```

**Key Methods**:
```typescript
await telegramBot.initialize()         // Initialize bot
await telegramBot.stop()               // Stop bot gracefully
telegramBot.startCleanupJob(60)        // Start cleanup job
telegramBot.isInitialized()            // Check if initialized
telegramBot.getBotInstance()           // Get bot instance
```

### 4. Module Exports (`src/bot/index.ts`)

**Purpose**: Clean module exports for easy importing.

**Exports**:
```typescript
import { telegramBot, TelegramBotHandler } from './bot';
import {
  handleStartCommand,
  handleInterviewCommand,
  handleStopCommand,
  handleStatusCommand,
  handleHelpCommand,
} from './bot';
```

## State Machine

The bot follows a state machine for interview flow:

```
idle
  ↓ /start
awaiting_name
  ↓ [user sends name]
awaiting_profession
  ↓ [user sends profession]
active_interview
  ↓ [interview continues]
  ↓ /stop or interview complete
completed
  ↓ /start
[cycle repeats]
```

## Integration with InterviewCoordinator

The bot integrates with the `InterviewCoordinator` for all interview logic:

```typescript
// Registration
await interviewCoordinator.startRegistration(chatId, userId);
await interviewCoordinator.handleNameResponse(chatId, name);
await interviewCoordinator.handleProfessionResponse(chatId, profession);

// Interview
await interviewCoordinator.processUserMessage(chatId, message);

// Status and control
interviewCoordinator.getInterviewStatus(chatId);
await interviewCoordinator.endInterview(chatId);
await interviewCoordinator.cancelInterview(chatId);
```

## Error Handling Strategy

### Network Errors
- Automatic retry with exponential backoff
- User notification after multiple failures
- Continue interview after recovery

### Claude API Errors
- Catch and log errors
- Send recovery message to user
- Ask user to repeat last response

### Session Errors
- Validate session exists before operations
- Prompt user to /start if no session
- Clear invalid sessions

### Telegram API Errors
- Polling error handler
- Bot error handler
- Graceful degradation

## Long Message Splitting

Telegram has a 4096 character limit per message. The bot handles this automatically:

### Algorithm
```typescript
1. Check message length
2. If ≤ 4096 chars: Send directly
3. If > 4096 chars:
   a. Split by paragraphs (\n\n)
   b. Accumulate paragraphs into chunks
   c. If paragraph > limit, split by sentences
   d. Send chunks with delays
   e. Show typing indicator between chunks
```

### Example
```typescript
// Input: 8000 character message
// Output: 2 chunks of ~4000 chars each
// Timing:
//   - Send chunk 1
//   - Wait 500ms
//   - Show typing indicator
//   - Send chunk 2
```

## Logging

Comprehensive logging throughout the bot:

```typescript
console.log('[TelegramBot] Message processed', {
  chatId,
  responseLength,
  currentBlock
});

console.error('[TelegramBot] Error handling message', {
  chatId,
  error: error.message
});
```

### Log Levels
- Info: Normal operations
- Warn: Non-critical issues
- Error: Failures and exceptions

## Usage

### Basic Setup

1. **Install dependencies**:
```bash
yarn install
```

2. **Configure environment**:
```bash
cp .env.template .env
# Edit .env with your tokens
```

3. **Start the bot**:
```bash
yarn dev          # Development mode
yarn build        # Build for production
yarn start        # Run production build
```

### Programmatic Usage

```typescript
import { telegramBot } from './bot';

async function main() {
  // Initialize
  await telegramBot.initialize();

  // Start cleanup job (optional)
  telegramBot.startCleanupJob(60);

  // Bot is now running...
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await telegramBot.stop();
  process.exit(0);
});

main();
```

## Testing

### Manual Testing Checklist

- [ ] /start command starts registration
- [ ] Name input is accepted
- [ ] Profession input starts interview
- [ ] Interview messages are processed
- [ ] /status shows correct state
- [ ] /stop ends interview gracefully
- [ ] /help displays help message
- [ ] Long messages are split correctly
- [ ] Typing indicators appear
- [ ] Error messages are user-friendly
- [ ] Multiple users can interview simultaneously
- [ ] Sessions are cleaned up after timeout

### Test Scenarios

#### Happy Path
```
User: /start
Bot: "Добрый день! Как вас зовут?"
User: "Елена"
Bot: "Спасибо! Кем вы работаете?"
User: "Маркетолог"
Bot: [Interview introduction]
User: [Continues answering questions]
User: /stop
Bot: [Thank you message + analysis]
```

#### Error Recovery
```
User: /start
Bot: "Добрый день! Как вас зовут?"
User: "Елена"
[Network error occurs]
Bot: "Извините, произошла техническая ошибка..."
User: [Repeats response]
Bot: [Continues normally]
```

#### Long Message
```
Bot: [Sends 6000 character response]
→ Splits into 2 chunks
→ Sends chunk 1
→ Shows typing...
→ Sends chunk 2
User: [Receives complete message]
```

## Performance Considerations

### Rate Limiting
- Telegram: Max 30 messages/second
- Bot adds 500ms delay between chunks
- Typing indicators don't count toward limit

### Memory Usage
- Sessions stored in-memory
- Cleanup job runs every hour
- Old sessions (>60 min) are removed

### Concurrent Users
- No artificial limits
- Each session is isolated
- Node.js event loop handles concurrency

## Security

### API Keys
- Stored in environment variables
- Never committed to git
- Validated on startup

### User Input
- All input is sanitized
- No code execution
- Messages stored as plain text

### Access Control
- No authentication required (open bot)
- Future: Can add whitelist of user IDs

## Monitoring

### Metrics to Track
- Active sessions count
- Average interview duration
- Message count per interview
- Error rate
- API usage

### Available Statistics
```typescript
const stats = interviewCoordinator.getStatistics();
// {
//   activeSessions: 5,
//   claudeSessions: 5,
//   claudeStats: {...}
// }
```

## Deployment

### Development
```bash
yarn dev
# Bot runs with hot reload
```

### Production
```bash
yarn build
yarn start
# Or use PM2:
pm2 start dist/index.js --name telegram-interview-bot
```

### Docker (Optional)
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

## Troubleshooting

### Bot Not Starting
- Check `TELEGRAM_BOT_TOKEN` in `.env`
- Check `ANTHROPIC_API_KEY` in `.env`
- Verify network connectivity
- Check bot permissions in BotFather

### Messages Not Processing
- Check session state with `/status`
- Try `/start` to create new session
- Check logs for errors
- Verify Claude API key is valid

### Long Messages Not Splitting
- Check `MAX_MESSAGE_LENGTH` in `.env`
- Verify it's set to 4096 or less
- Check logs for split attempts

### Sessions Not Cleaning Up
- Verify cleanup job is started
- Check `SESSION_TIMEOUT_MINUTES` in `.env`
- Manual cleanup: `interviewCoordinator.cleanupStaleSessions()`

## Future Enhancements

### Planned Features
1. **Voice Message Support** - Transcribe audio responses
2. **Multi-language Support** - Detect and adapt language
3. **Scheduled Interviews** - Book interview sessions
4. **Analytics Dashboard** - Visualize interview data
5. **Export Formats** - PDF, DOCX transcript export
6. **Admin Panel** - Manage interviews remotely

### Code Improvements
1. **Unit Tests** - Full test coverage
2. **Integration Tests** - End-to-end scenarios
3. **Redis Support** - Persistent sessions
4. **Webhook Mode** - Alternative to polling
5. **Rate Limit Handler** - Exponential backoff
6. **Metrics Export** - Prometheus/Grafana integration

## API Reference

### TelegramBotHandler

```typescript
class TelegramBotHandler {
  // Initialize bot
  async initialize(): Promise<void>

  // Stop bot gracefully
  async stop(): Promise<void>

  // Start cleanup job
  startCleanupJob(intervalMinutes: number): void

  // Check initialization status
  isInitialized(): boolean

  // Get bot instance (for advanced usage)
  getBotInstance(): TelegramBot
}
```

### Command Handlers

```typescript
// All commands follow this pattern:
async function handleXxxCommand(
  bot: TelegramBot,
  chatId: number,
  userId?: number
): Promise<void>

// Available commands:
handleStartCommand(bot, chatId, userId)
handleInterviewCommand(bot, chatId, userId)
handleStopCommand(bot, chatId)
handleStatusCommand(bot, chatId)
handleHelpCommand(bot, chatId)
handleUnknownCommand(bot, chatId, command)

// Setup function:
setupBotCommands(bot)
```

## Conclusion

The Telegram bot implementation provides a robust, production-ready solution for conducting deep interviews via Telegram. It features:

- ✅ Clean, modular architecture
- ✅ Comprehensive error handling
- ✅ Support for concurrent users
- ✅ Automatic message splitting
- ✅ Session management and cleanup
- ✅ User-friendly Russian interface
- ✅ Integration with Claude Agent SDK
- ✅ Real-time transcript saving
- ✅ Graceful shutdown handling

The implementation is ready for deployment and can handle multiple simultaneous interviews with proper error recovery and user experience optimizations.
