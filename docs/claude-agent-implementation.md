# Claude Agent SDK Implementation Guide

## Overview

This document explains the implementation of Claude Agent SDK integration for the Telegram interview bot. The implementation follows the architecture defined in `telegram-interview-bot-architecture.md` and uses the TypeScript SDK documentation from `agent-sdk/typescript-sdk.md`.

## Architecture

```
┌─────────────────────────┐
│  Telegram Bot Handler   │
│  (sends/receives msgs)  │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  InterviewCoordinator   │
│  - Lifecycle management │
│  - State transitions    │
│  - Real-time transcript │
└───────────┬─────────────┘
            │
     ┌──────┴──────┐
     ▼             ▼
┌──────────┐  ┌──────────┐
│  Claude  │  │ Storage  │
│  Agent   │  │  Layer   │
└──────────┘  └──────────┘
```

## Key Components

### 1. ClaudeInterviewAgent (`src/interview/claude-agent.ts`)

**Purpose**: Direct interface with Claude API using the Agent SDK

**Key Features**:
- Loads interview guide as system prompt
- Manages conversation context per session
- Streams responses using `query()` function
- Detects interview block transitions
- Generates final analysis

**Methods**:

```typescript
// Initialize the agent (must be called first)
async initialize(): Promise<void>

// Start a new interview
async startInterview(sessionId: string, userName: string, profession: string): Promise<string>

// Process user messages
async processMessage(sessionId: string, userMessage: string, isSystemMessage?: boolean): Promise<string>

// End interview and get analysis
async endInterview(sessionId: string): Promise<string>

// Get conversation history
getConversationHistory(sessionId: string): ConversationMessage[]

// Detect current interview block
detectCurrentBlock(sessionId: string): string

// Session management
clearSession(sessionId: string): void
getActiveSessions(): string[]
getSessionStats(): SessionStats
```

**Implementation Details**:

1. **Context Management**: Each Telegram chat gets a unique session ID (`chat_${chatId}`). The agent maintains a Map of conversation contexts.

2. **Streaming**: Uses Claude SDK's `query()` function with async iteration:
```typescript
const stream = query({
  prompt: conversationHistory,
  systemPrompt: this.systemPrompt,
  apiKey: config.anthropicApiKey,
  model: 'claude-3-5-sonnet-20241022',
  maxTokens: 4096,
  allowedTools: ['read_file', 'write_file', 'edit_file'],
  allowedDirectories: [config.transcriptBasePath],
});

for await (const message of stream) {
  if (message.role === 'assistant' && message.content) {
    fullResponse += message.content;
  }
}
```

3. **Block Detection**: Analyzes conversation content to determine which interview block (intro, block1-4, conclusion) the conversation is in. Uses keyword matching and message count heuristics.

4. **Error Handling**: Comprehensive try-catch blocks with detailed logging. Handles rate limits gracefully.

### 2. InterviewCoordinator (`src/interview/coordinator.ts`)

**Purpose**: Orchestrates the complete interview flow and integrates all components

**Key Features**:
- Manages interview lifecycle (registration → interview → completion)
- Coordinates between Claude Agent, Session Store, and File Manager
- Real-time transcript saving after every exchange
- State management (idle, awaiting_name, awaiting_profession, active_interview, completed)
- Automatic cleanup of stale sessions

**Methods**:

```typescript
// Initialize coordinator
async initialize(): Promise<void>

// Registration flow
async startRegistration(chatId: number, userId: number): Promise<string>
async handleNameResponse(chatId: number, name: string): Promise<string>
async handleProfessionResponse(chatId: number, profession: string): Promise<string>

// Interview flow
async processUserMessage(chatId: number, userMessage: string): Promise<string>
async endInterview(chatId: number): Promise<string>
async cancelInterview(chatId: number): Promise<string>

// Status & monitoring
getInterviewStatus(chatId: number): InterviewStatus
getConversationHistory(chatId: number): ConversationMessage[]
getStatistics(): CoordinatorStats
cleanupStaleSessions(maxAgeMinutes: number): number
```

**State Flow**:

```
idle
  ↓ /start
awaiting_name
  ↓ [user provides name]
awaiting_profession
  ↓ [user provides profession]
active_interview
  ↓ [multiple exchanges]
completed or cancelled
```

**Transcript Management**:

The coordinator automatically saves every message to the transcript file:

1. **User message arrives** → Save to transcript
2. **Send to Claude** → Get response
3. **Claude responds** → Save to transcript
4. **Block transition detected** → Add section header
5. **Interview ends** → Add analysis section

All transcript operations use the `FileManager` which handles:
- Unique filename generation with timestamps
- Markdown formatting
- Section headers for block transitions
- Final analysis appending

### 3. Integration with Storage Layer

The implementation seamlessly integrates with existing storage components:

**SessionStore** (`src/storage/session-store.ts`):
- Tracks active sessions by chat ID
- Stores user information (name, profession)
- Maintains state and current block
- Provides cleanup for stale sessions

**FileManager** (`src/storage/file-manager.ts`):
- Creates unique transcript files
- Appends messages in real-time
- Adds section headers
- Adds final analysis
- Handles all file system errors

## Usage Example

### Basic Integration (for Telegram Bot)

```typescript
import { interviewCoordinator } from './interview';

// 1. Initialize once at startup
await interviewCoordinator.initialize();

// 2. User sends /start command
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);
  await bot.sendMessage(chatId, welcomeMsg);
});

// 3. Handle user messages based on state
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const status = interviewCoordinator.getInterviewStatus(chatId);

  if (status.state === 'awaiting_name') {
    const response = await interviewCoordinator.handleNameResponse(chatId, msg.text);
    await bot.sendMessage(chatId, response);
  }
  else if (status.state === 'awaiting_profession') {
    const response = await interviewCoordinator.handleProfessionResponse(chatId, msg.text);
    await bot.sendMessage(chatId, response);
  }
  else if (status.state === 'active_interview') {
    // Show typing indicator
    await bot.sendChatAction(chatId, 'typing');

    const response = await interviewCoordinator.processUserMessage(chatId, msg.text);
    await bot.sendMessage(chatId, response);
  }
});

// 4. Handle /stop command
bot.onText(/\/stop/, async (msg) => {
  const chatId = msg.chat.id;
  const farewell = await interviewCoordinator.endInterview(chatId);
  await bot.sendMessage(chatId, farewell);
});
```

### Advanced Usage (Direct Claude Agent)

```typescript
import { claudeAgent } from './interview/claude-agent';

// Initialize
await claudeAgent.initialize();

// Start interview
const response = await claudeAgent.startInterview('session-123', 'Иван', 'Программист');

// Process messages
const reply = await claudeAgent.processMessage('session-123', 'Я использую Яндекс.Еда');

// Check current block
const block = claudeAgent.detectCurrentBlock('session-123');

// Get stats
const stats = claudeAgent.getSessionStats();
```

## Claude SDK Configuration

The implementation uses these Claude SDK options:

```typescript
query({
  prompt: conversationHistory,           // Built from context
  systemPrompt: interviewGuideContent,   // Loaded from config/interview-guide.md
  apiKey: config.anthropicApiKey,        // From environment
  model: 'claude-3-5-sonnet-20241022',   // Latest Sonnet model
  maxTokens: 4096,                       // Response limit
  allowedTools: [                        // File operations only
    'read_file',
    'write_file',
    'edit_file'
  ],
  allowedDirectories: [                  // Restrict to transcripts
    config.transcriptBasePath
  ],
})
```

## Error Handling

### API Errors

```typescript
try {
  const response = await claudeAgent.processMessage(sessionId, message);
} catch (error) {
  if (error.message.includes('rate limit')) {
    // Handle rate limiting
    await bot.sendMessage(chatId, 'Пожалуйста, подождите немного и повторите попытку.');
  } else {
    // General error
    await bot.sendMessage(chatId, 'Извините, произошла техническая ошибка.');
    logger.error('Claude API error:', error);
  }
}
```

### Session Errors

```typescript
const status = interviewCoordinator.getInterviewStatus(chatId);
if (!status.active) {
  await bot.sendMessage(chatId, 'У вас нет активного интервью. Используйте /start');
  return;
}
```

### Transcript Errors

Transcript operations never throw to the caller - they log errors and continue:

```typescript
private async saveMessageToTranscript(chatId: number, message: ConversationMessage) {
  try {
    await fileManager.appendToTranscript(path, message);
  } catch (error) {
    console.error('Failed to save to transcript:', error);
    // Don't throw - interview can continue
  }
}
```

## Logging

All components provide detailed structured logging:

```typescript
console.log('[ClaudeAgent] Processing message', {
  sessionId,
  messageLength: userMessage.length,
  isSystemMessage,
});

console.log('[Coordinator] Block transition detected', {
  chatId,
  from: session.currentBlock,
  to: currentBlock,
});

console.log('[FileManager] Appended message to transcript', {
  path: filePath,
  role: message.role,
  length: message.content.length,
});
```

## Testing

See `src/interview/example-usage.ts` for comprehensive examples:

```bash
# Run specific example
ts-node src/interview/example-usage.ts
```

Examples include:
1. Complete interview flow
2. Error handling scenarios
3. Session cleanup
4. Direct Claude agent usage
5. Interview cancellation

## Performance Considerations

### Context Window Management

- Claude SDK automatically handles context compaction
- Interview guide is ~8KB, leaves plenty of room for conversation
- Each message exchange adds ~500-1000 tokens on average
- Claude 3.5 Sonnet has 200K context window

### Rate Limiting

- Claude API has rate limits per API key
- Implement exponential backoff for rate limit errors
- Consider queueing for high-volume scenarios

### Memory Usage

- Each active session stores conversation context in memory
- Cleanup stale sessions regularly:
  ```typescript
  // Run every hour
  setInterval(() => {
    coordinator.cleanupStaleSessions(60); // 60 minutes
  }, 60 * 60 * 1000);
  ```

### File System

- Each interview creates one transcript file
- Files are written incrementally (append-only)
- No caching needed - files are written once

## Security

### API Key Protection

```typescript
// ✓ Good - from environment
apiKey: config.anthropicApiKey

// ✗ Bad - never hardcode
apiKey: 'sk-ant-...'
```

### Directory Access Control

```typescript
// Restrict Claude to only transcript directory
allowedDirectories: [config.transcriptBasePath]
```

### Input Sanitization

FileManager sanitizes all user inputs for filenames:

```typescript
private sanitizeForFilename(str: string): string {
  return str
    .replace(/[\/\\:*?"<>|]/g, '')  // Remove invalid chars
    .replace(/\s+/g, '_')            // Replace spaces
    .trim();
}
```

## Deployment Checklist

- [ ] Set `ANTHROPIC_API_KEY` environment variable
- [ ] Set `TELEGRAM_BOT_TOKEN` environment variable
- [ ] Set `TRANSCRIPT_BASE_PATH` if not using default
- [ ] Verify `config/interview-guide.md` exists and is readable
- [ ] Test initialization: `await interviewCoordinator.initialize()`
- [ ] Set up session cleanup interval
- [ ] Configure logging (logLevel in config)
- [ ] Monitor API usage and costs
- [ ] Set up error alerting

## Monitoring

### Key Metrics

```typescript
// Get current statistics
const stats = interviewCoordinator.getStatistics();
console.log(`Active sessions: ${stats.activeSessions}`);
console.log(`Total messages: ${stats.claudeStats.totalMessages}`);
console.log(`Avg messages/session: ${stats.claudeStats.averageMessagesPerSession}`);
```

### Health Checks

```typescript
// Check if coordinator is initialized
try {
  const stats = interviewCoordinator.getStatistics();
  console.log('✓ Coordinator healthy');
} catch (error) {
  console.error('✗ Coordinator not initialized');
}
```

## Troubleshooting

### Issue: "ClaudeInterviewAgent is not initialized"

**Solution**: Call `await interviewCoordinator.initialize()` at startup

### Issue: "Interview guide is empty"

**Solution**: Verify `config/interview-guide.md` exists and has content

### Issue: "Session not found"

**Solution**: Session may have been cleaned up. Ask user to start again with `/start`

### Issue: Rate limit errors

**Solution**: Implement exponential backoff and queue requests

### Issue: Context window exceeded

**Solution**: Should not happen with current implementation. If it does, Claude SDK will auto-compact.

## Future Enhancements

1. **Streaming to User**: Stream Claude's responses to Telegram in real-time
2. **Resume Capability**: Save context to disk to survive restarts
3. **Multi-language**: Detect user language and adapt
4. **Voice Support**: Transcribe voice messages
5. **Analytics Dashboard**: Visualize interview metrics
6. **Custom Tools**: Add specialized tools for research tasks

## References

- Architecture: `docs/telegram-interview-bot-architecture.md`
- SDK Docs: `docs/agent-sdk/typescript-sdk.md`
- Interview Guide: `config/interview-guide.md`
- Type Definitions: `src/types/index.ts`
