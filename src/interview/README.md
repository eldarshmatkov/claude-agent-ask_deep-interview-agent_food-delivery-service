# Interview Module - Claude Agent SDK Integration

## Overview

This module provides a complete integration with Claude Agent SDK for conducting professional deep interviews about food delivery services via Telegram. It implements the architecture defined in `docs/telegram-interview-bot-architecture.md`.

## Quick Start

```typescript
import { interviewCoordinator } from './interview';

// 1. Initialize (once at startup)
await interviewCoordinator.initialize();

// 2. Start a new interview
const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);

// 3. Handle user responses
const response = await interviewCoordinator.processUserMessage(chatId, userMessage);

// 4. End interview
const farewell = await interviewCoordinator.endInterview(chatId);
```

## Components

### ClaudeInterviewAgent (`claude-agent.ts`)

Direct interface with Claude API. Handles:
- System prompt loading from interview guide
- Streaming responses
- Conversation context management
- Block transition detection
- Final analysis generation

**Key Methods:**
```typescript
await claudeAgent.initialize();
const intro = await claudeAgent.startInterview(sessionId, name, profession);
const response = await claudeAgent.processMessage(sessionId, userMessage);
const analysis = await claudeAgent.endInterview(sessionId);
```

### InterviewCoordinator (`coordinator.ts`)

Orchestrates the complete interview flow. Handles:
- State management (awaiting_name → awaiting_profession → active_interview)
- Integration with Session Store and File Manager
- Real-time transcript saving
- Error recovery

**Key Methods:**
```typescript
await coordinator.initialize();

// Registration flow
await coordinator.startRegistration(chatId, userId);
await coordinator.handleNameResponse(chatId, name);
await coordinator.handleProfessionResponse(chatId, profession);

// Interview flow
await coordinator.processUserMessage(chatId, userMessage);
await coordinator.endInterview(chatId);

// Status & monitoring
const status = coordinator.getInterviewStatus(chatId);
const stats = coordinator.getStatistics();
```

## Interview Flow

```
1. /start
   ↓
2. Bot: "Как вас зовут?"
   User: [name]
   ↓
3. Bot: "Кем вы работаете?"
   User: [profession]
   ↓
4. Bot: [Introduction from Claude]
   ↓
5. Conversation loop:
   User → Claude → User → Claude ...
   (Auto-saves to transcript)
   ↓
6. /stop or natural conclusion
   ↓
7. Bot: [Analysis + Thank you]
```

## File Structure

```
src/interview/
├── claude-agent.ts       # Claude SDK integration
├── coordinator.ts        # Interview orchestration
├── index.ts             # Module exports
├── example-usage.ts     # Usage examples
└── README.md           # This file

Integration points:
├── ../storage/session-store.ts  # Session management
├── ../storage/file-manager.ts   # Transcript files
├── ../types/index.ts           # Type definitions
└── ../../config/bot-config.ts  # Configuration
```

## Usage Examples

### Example 1: Basic Integration with Telegram Bot

```typescript
import TelegramBot from 'node-telegram-bot-api';
import { interviewCoordinator } from './interview';

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN!, { polling: true });

// Initialize at startup
await interviewCoordinator.initialize();

// Handle /start command
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from!.id;

  try {
    const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);
    await bot.sendMessage(chatId, welcomeMsg);
  } catch (error) {
    await bot.sendMessage(chatId, 'Извините, произошла ошибка. Попробуйте снова.');
    console.error('Error starting registration:', error);
  }
});

// Handle all text messages
bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;

  const chatId = msg.chat.id;
  const status = interviewCoordinator.getInterviewStatus(chatId);

  try {
    let response: string;

    switch (status.state) {
      case 'awaiting_name':
        response = await interviewCoordinator.handleNameResponse(chatId, msg.text);
        break;

      case 'awaiting_profession':
        response = await interviewCoordinator.handleProfessionResponse(chatId, msg.text);
        break;

      case 'active_interview':
        // Show typing indicator
        await bot.sendChatAction(chatId, 'typing');
        response = await interviewCoordinator.processUserMessage(chatId, msg.text);
        break;

      default:
        response = 'Используйте /start чтобы начать интервью';
    }

    await bot.sendMessage(chatId, response);
  } catch (error) {
    await bot.sendMessage(chatId, 'Извините, произошла техническая ошибка.');
    console.error('Error processing message:', error);
  }
});

// Handle /stop command
bot.onText(/\/stop/, async (msg) => {
  const chatId = msg.chat.id;

  try {
    const farewell = await interviewCoordinator.endInterview(chatId);
    await bot.sendMessage(chatId, farewell);
  } catch (error) {
    await bot.sendMessage(chatId, 'Ошибка при завершении интервью.');
    console.error('Error ending interview:', error);
  }
});

// Periodic cleanup
setInterval(() => {
  const cleaned = interviewCoordinator.cleanupStaleSessions(60);
  console.log(`Cleaned up ${cleaned} stale sessions`);
}, 60 * 60 * 1000); // Every hour
```

### Example 2: Status Monitoring

```typescript
// Get status for a specific chat
const status = interviewCoordinator.getInterviewStatus(chatId);
console.log({
  active: status.active,
  state: status.state,
  currentBlock: status.currentBlock,
  messageCount: status.messageCount,
  duration: status.duration,
});

// Get overall statistics
const stats = interviewCoordinator.getStatistics();
console.log({
  activeSessions: stats.activeSessions,
  claudeSessions: stats.claudeSessions,
  totalMessages: stats.claudeStats.totalMessages,
  avgMessagesPerSession: stats.claudeStats.averageMessagesPerSession,
});
```

### Example 3: Interview Cancellation

```typescript
bot.onText(/\/cancel/, async (msg) => {
  const chatId = msg.chat.id;

  try {
    const cancelMsg = await interviewCoordinator.cancelInterview(chatId);
    await bot.sendMessage(chatId, cancelMsg);
  } catch (error) {
    await bot.sendMessage(chatId, 'Ошибка при отмене интервью.');
  }
});
```

### Example 4: Error Handling with Retry

```typescript
async function processMessageWithRetry(chatId: number, message: string, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await interviewCoordinator.processUserMessage(chatId, message);
    } catch (error) {
      if (error instanceof Error && error.message.includes('rate limit')) {
        // Exponential backoff for rate limits
        const delay = Math.pow(2, i) * 1000;
        console.log(`Rate limited, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error; // Other errors, don't retry
    }
  }
  throw new Error('Max retries exceeded');
}
```

### Example 5: Conversation History Export

```typescript
// Get full conversation history for analysis
const history = interviewCoordinator.getConversationHistory(chatId);

// Export to JSON
const exportData = {
  userName: session.userName,
  profession: session.profession,
  startTime: session.startTime,
  messages: history.map(msg => ({
    role: msg.role,
    content: msg.content,
    timestamp: msg.timestamp,
  })),
};

await fs.writeFile('export.json', JSON.stringify(exportData, null, 2));
```

## Configuration

Required environment variables:

```bash
ANTHROPIC_API_KEY=sk-ant-...         # Your Claude API key
TELEGRAM_BOT_TOKEN=123:ABC...        # Telegram bot token
TRANSCRIPT_BASE_PATH=./agents/deep-interview  # Where to save transcripts
SESSION_TIMEOUT_MINUTES=60           # Session timeout
```

## Interview Guide

The interview guide is loaded from `config/interview-guide.md`. It defines:
- Interview structure (intro, 4 blocks, conclusion)
- Question guidelines
- Interviewer behavior (neutral, active listening)
- Transcript management rules

To customize the interview, edit this file. Changes take effect after restarting the coordinator.

## Transcript Files

Each interview generates a unique transcript file:

**Format:** `{Name}_{Profession}_{Date}_{Time}.md`

**Example:** `Елена_Маркетолог_2025-10-02_14-30.md`

**Structure:**
```markdown
# Глубинное интервью: Исследование сервисов доставки еды

**Респондент**: Елена
**Профессия**: Маркетолог
**Дата**: 2025-10-02
**Время начала**: 14:30

---

## Вводная часть

**Интервьюер**: [Introduction...]

**Елена**: [Response...]

---

## Блок 1: Опыт использования сервисов

[Conversation continues...]

---

## Анализ и выводы

[Final analysis from Claude...]
```

## API Reference

### InterviewCoordinator

#### `initialize(): Promise<void>`
Initialize the coordinator. Must be called before any other operations.

#### `startRegistration(chatId: number, userId: number): Promise<string>`
Begin the registration process. Returns welcome message asking for name.

#### `handleNameResponse(chatId: number, name: string): Promise<string>`
Process user's name. Returns prompt asking for profession.

#### `handleProfessionResponse(chatId: number, profession: string): Promise<string>`
Process user's profession, create transcript, start interview. Returns Claude's introduction.

#### `processUserMessage(chatId: number, userMessage: string): Promise<string>`
Process a user message during active interview. Returns Claude's response.

#### `endInterview(chatId: number): Promise<string>`
End the interview and generate analysis. Returns farewell message.

#### `cancelInterview(chatId: number): Promise<string>`
Cancel an active interview. Returns cancellation message.

#### `getInterviewStatus(chatId: number): InterviewStatus`
Get current interview status (state, block, duration, etc.).

#### `getConversationHistory(chatId: number): ConversationMessage[]`
Get full conversation history for a session.

#### `cleanupStaleSessions(maxAgeMinutes: number): number`
Clean up sessions older than specified age. Returns count of cleaned sessions.

#### `getStatistics(): CoordinatorStats`
Get overall statistics (active sessions, message counts, etc.).

### ClaudeInterviewAgent

#### `initialize(): Promise<void>`
Initialize the agent by loading interview guide and validating API key.

#### `startInterview(sessionId: string, userName: string, profession: string): Promise<string>`
Start a new interview. Returns initial greeting.

#### `processMessage(sessionId: string, userMessage: string, isSystemMessage?: boolean): Promise<string>`
Process a message and get Claude's response.

#### `endInterview(sessionId: string): Promise<string>`
End interview and generate analysis.

#### `getConversationHistory(sessionId: string): ConversationMessage[]`
Get conversation history for a session.

#### `detectCurrentBlock(sessionId: string): string`
Detect which interview block the conversation is in.

#### `clearSession(sessionId: string): void`
Clear session context.

#### `getActiveSessions(): string[]`
Get all active session IDs.

#### `getSessionStats(): SessionStats`
Get statistics about active sessions.

## Error Handling

All methods throw errors that should be caught and handled:

```typescript
try {
  const response = await interviewCoordinator.processUserMessage(chatId, message);
} catch (error) {
  console.error('Error:', error);
  // Notify user
  // Log for monitoring
  // Potentially retry
}
```

Common error scenarios:
- **Not initialized**: Call `initialize()` first
- **Session not found**: User needs to `/start` again
- **Rate limit**: Implement exponential backoff
- **API error**: Check API key and network
- **File system error**: Check permissions and disk space

## Performance

### Memory Usage

Each active session stores:
- Conversation context (~1-2 KB per message)
- Session metadata (~500 bytes)

Example: 100 concurrent interviews with 30 messages each = ~6-12 MB

### API Costs

Claude 3.5 Sonnet pricing (as of Jan 2025):
- Input: ~$3 per 1M tokens
- Output: ~$15 per 1M tokens

Average interview:
- ~30 exchanges
- ~15,000 input tokens (interview guide + conversation)
- ~5,000 output tokens
- **Cost: ~$0.10-0.15 per interview**

### Optimization Tips

1. **Cleanup regularly**: Run `cleanupStaleSessions()` every hour
2. **Monitor API usage**: Track tokens per interview
3. **Batch operations**: Process multiple messages in parallel
4. **Cache interview guide**: Loaded once at initialization
5. **Stream responses**: Use streaming for better UX (future enhancement)

## Testing

Run the example file to test all functionality:

```bash
# Run all examples
ts-node src/interview/example-usage.ts

# Or import specific examples
import { exampleCompleteInterview } from './example-usage';
await exampleCompleteInterview();
```

Examples cover:
- Complete interview flow
- Error handling
- Session cleanup
- Direct Claude usage
- Interview cancellation

## Troubleshooting

### "ClaudeInterviewAgent is not initialized"

**Cause:** Forgot to call `initialize()`

**Solution:**
```typescript
await interviewCoordinator.initialize();
```

### "Interview guide is empty"

**Cause:** Interview guide file missing or empty

**Solution:** Verify `config/interview-guide.md` exists and has content

### "Session not found"

**Cause:** Session was cleaned up or never created

**Solution:** Ask user to start again with `/start`

### Rate limit errors

**Cause:** Too many requests to Claude API

**Solution:** Implement exponential backoff and request queuing

### Context window exceeded

**Cause:** Conversation too long (very rare with 200K context)

**Solution:** Claude SDK auto-compacts. If still an issue, manually summarize.

## Logging

All components provide detailed structured logging:

```typescript
console.log('[ClaudeAgent] Processing message', { sessionId, messageLength });
console.log('[Coordinator] Block transition', { chatId, from, to });
console.log('[FileManager] Appended message', { path, role, length });
```

Log levels (configure via `LOG_LEVEL` env var):
- `error`: Errors only
- `warn`: Warnings and errors
- `info`: General info (default)
- `debug`: Detailed debugging
- `verbose`: Everything

## Contributing

When adding features:

1. **Maintain logging**: Use structured logging with context
2. **Handle errors**: Try-catch with meaningful error messages
3. **Update types**: Add to `src/types/index.ts`
4. **Add tests**: Add example to `example-usage.ts`
5. **Document**: Update this README and implementation guide

## License

MIT

## Support

For issues and questions:
1. Check troubleshooting section
2. Review `docs/claude-agent-implementation.md`
3. Check example usage in `example-usage.ts`
4. Review Claude SDK docs in `docs/agent-sdk/typescript-sdk.md`
