# Storage Layer

This directory contains the storage layer implementation for the Telegram interview bot.

## Files

### `session-store.ts`
Manages in-memory interview sessions with the following features:
- **Map-based storage** for O(1) lookups by chatId
- **Auto-cleanup** of stale sessions based on configurable timeout
- **Type-safe operations** using TypeScript interfaces
- **Lifecycle logging** for debugging and monitoring

### `file-manager.ts`
Handles all file operations for interview transcripts:
- **Creates unique transcript files** with timestamps
- **Real-time appending** of conversation exchanges
- **Section management** for interview blocks
- **Final analysis** integration
- **Error handling** for file system operations

## Usage Examples

### Session Store

```typescript
import { sessionStore } from './storage/session-store';

// Create a new session
const session = sessionStore.create(chatId, userId);

// Update session data
sessionStore.setName(chatId, 'Елена');
sessionStore.setProfession(chatId, 'Маркетолог');
sessionStore.setState(chatId, 'active_interview');

// Get session
const currentSession = sessionStore.get(chatId);

// Update with partial data
sessionStore.update(chatId, {
  currentBlock: 'block1',
  transcriptPath: '/path/to/transcript.md'
});

// Clean up old sessions (run periodically)
const removed = sessionStore.cleanup(60); // Remove sessions older than 60 minutes

// Remove specific session
sessionStore.remove(chatId);
```

### File Manager

```typescript
import { fileManager } from './storage/file-manager';

// Create a new transcript file
const filePath = await fileManager.createTranscriptFile('Елена', 'Маркетолог');
// Returns: ./agents/deep-interview/Елена_Маркетолог_2025-10-02_14-30.md

// Append interviewer's question
await fileManager.appendToTranscript(filePath, {
  role: 'assistant',
  content: 'Расскажите, какими сервисами доставки вы пользуетесь?',
  timestamp: new Date()
});

// Append user's response
await fileManager.appendToTranscript(filePath, {
  role: 'user',
  content: 'Я обычно использую Яндекс.Еду иDelivery Club',
  timestamp: new Date(),
  userName: 'Елена'
});

// Add section header for new interview block
await fileManager.addSectionHeader(filePath, 'Блок 1: Опыт использования сервисов');

// Add final analysis when interview completes
await fileManager.addAnalysisToTranscript(filePath, `
### Основные паттерны
- Использует два основных сервиса регулярно
- Ценит скорость доставки превыше всего

### Главные мотивации
- Экономия времени
- Удобство заказа

### Факторы удовлетворенности
- Быстрая доставка
- Широкий выбор ресторанов

### Основные боли
- Высокие цены на доставку
- Иногда холодная еда
`);
```

## Integration Example

Here's how these components work together in a bot handler:

```typescript
import { sessionStore } from './storage/session-store';
import { fileManager } from './storage/file-manager';

async function handleUserMessage(chatId: number, message: string) {
  // Get active session
  const session = sessionStore.get(chatId);

  if (!session) {
    // Create new session if doesn't exist
    await handleStartCommand(chatId, userId);
    return;
  }

  // Append user message to transcript
  await fileManager.appendToTranscript(session.transcriptPath, {
    role: 'user',
    content: message,
    timestamp: new Date(),
    userName: session.userName
  });

  // Process with Claude and get response
  const response = await getClaudeResponse(message, session);

  // Append Claude's response to transcript
  await fileManager.appendToTranscript(session.transcriptPath, {
    role: 'assistant',
    content: response,
    timestamp: new Date()
  });

  // Send response to user via Telegram
  await bot.sendMessage(chatId, response);
}

async function handleStartCommand(chatId: number, userId: number) {
  // Create session
  const session = sessionStore.create(chatId, userId);
  sessionStore.setState(chatId, 'awaiting_name');

  await bot.sendMessage(chatId, 'Добрый день! Как вас зовут?');
}

async function handleNameResponse(chatId: number, name: string) {
  sessionStore.setName(chatId, name);
  sessionStore.setState(chatId, 'awaiting_profession');

  await bot.sendMessage(chatId, 'Кем вы работаете?');
}

async function handleProfessionResponse(chatId: number, profession: string) {
  const session = sessionStore.get(chatId);

  // Update session
  sessionStore.setProfession(chatId, profession);

  // Create transcript file
  const transcriptPath = await fileManager.createTranscriptFile(
    session!.userName,
    profession
  );

  // Save path to session
  sessionStore.setTranscriptPath(chatId, transcriptPath);
  sessionStore.setState(chatId, 'active_interview');

  // Start interview
  await beginInterview(chatId);
}

async function handleInterviewEnd(chatId: number) {
  const session = sessionStore.get(chatId);

  if (session) {
    // Add final analysis
    await fileManager.addAnalysisToTranscript(session.transcriptPath);

    // Thank user
    await bot.sendMessage(
      chatId,
      'Большое спасибо за ваше время! Ваш опыт очень ценен для нашего исследования.'
    );

    // Clean up session
    sessionStore.remove(chatId);
  }
}
```

## Design Decisions

### 1. **Singleton Instances**
Both `SessionStore` and `FileManager` export singleton instances (`sessionStore`, `fileManager`) for convenience. This ensures:
- Single source of truth for session data
- Consistent file operations across the application
- Easy dependency injection in tests (can still instantiate new instances)

### 2. **Timestamp-based Filenames**
Transcript files use current timestamp in the filename format:
```
{name}_{profession}_{YYYY-MM-DD}_{HH-MM}.md
```
This ensures:
- Each interview gets a unique file
- Same person can be interviewed multiple times
- Files are naturally sorted chronologically
- No risk of overwriting existing transcripts

### 3. **Structured Logging**
All operations include structured console.log calls with:
- Component prefix (e.g., `[SessionStore]`, `[FileManager]`)
- Action description
- Relevant context data (chatId, paths, timestamps)
- Error details when failures occur

This enables:
- Easy debugging during development
- Production monitoring with log aggregation tools
- Audit trail of all operations

### 4. **Error Handling**
- All async operations are wrapped in try-catch blocks
- Errors include descriptive messages with context
- Failed operations throw errors up to callers
- Non-critical warnings logged without throwing

### 5. **Auto-cleanup for Sessions**
The `cleanup()` method in SessionStore:
- Takes `maxAgeMinutes` as parameter (from config)
- Should be called periodically (e.g., every 10 minutes)
- Removes sessions older than the threshold
- Returns count of cleaned sessions for monitoring
- Logs details about each removed session

### 6. **Markdown Format Consistency**
File operations maintain the exact format specified in the interview guide:
- Headers with metadata (name, profession, date, time)
- Section dividers with `---`
- Proper role prefixes (`**Интервьюер**:`, `**{Name}**:`)
- Analysis section at the end
- Consistent spacing and formatting

### 7. **Type Safety**
All methods use TypeScript types from `src/types/index.ts`:
- `InterviewSession` for session data
- `ConversationMessage` for transcript entries
- `SessionState` for state management
- Ensures compile-time safety and IDE autocomplete

## Periodic Cleanup

To run automatic session cleanup, add this to your bot initialization:

```typescript
import { sessionStore } from './storage/session-store';
import { config } from '../config/bot-config';

// Run cleanup every 10 minutes
setInterval(() => {
  const removed = sessionStore.cleanup(config.sessionTimeoutMinutes);
  if (removed > 0) {
    console.log(`[Cleanup] Removed ${removed} stale sessions`);
  }
}, 10 * 60 * 1000); // 10 minutes
```

## Testing

Example test scenarios to verify the implementation:

1. **Session lifecycle**: Create → Update → Retrieve → Remove
2. **Concurrent sessions**: Multiple users with different chatIds
3. **File creation**: Unique filenames with timestamps
4. **Transcript appending**: Alternating user/assistant messages
5. **Section headers**: Block transitions
6. **Cleanup**: Old sessions removed, active sessions preserved
7. **Error handling**: Non-existent paths, invalid data
8. **Filename sanitization**: Special characters, spaces
