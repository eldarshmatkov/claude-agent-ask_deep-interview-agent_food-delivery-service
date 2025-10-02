# Telegram Deep Interview Bot - Architecture

## Overview

A Telegram bot that conducts professional deep interviews about food delivery services using Claude Agent SDK, following the structured interview guide from Assignment 3.

## System Architecture

```
┌─────────────────┐
│  Telegram User  │
└────────┬────────┘
         │ Messages
         ▼
┌─────────────────────────┐
│   Telegram Bot API      │
│   (node-telegram-bot)   │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Interview Coordinator  │
│  - Session Management   │
│  - State Tracking       │
│  - User Registration    │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Claude Agent SDK       │
│  - Interview Agent      │
│  - Dialogue Management  │
│  - Response Generation  │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Storage Layer          │
│  - Transcript Files     │
│  - Session State        │
│  - User Profiles        │
└─────────────────────────┘
```

## Components

### 1. Telegram Bot Handler
**Technology**: `node-telegram-bot-api`
**Responsibilities**:
- Receive messages from Telegram users
- Send responses back to users
- Handle commands (/start, /interview, /stop)
- Manage inline keyboards for user interactions

### 2. Interview Coordinator
**Responsibilities**:
- Track active interview sessions
- Map Telegram chat_id to interview sessions
- Store user information (name, profession)
- Manage interview lifecycle (start, progress, complete)
- Create and update transcript files

**State Management**:
```typescript
interface InterviewSession {
  chatId: number;
  userId: number;
  userName: string;
  profession: string;
  startTime: Date;
  currentBlock: 'intro' | 'block1' | 'block2' | 'block3' | 'block4' | 'conclusion';
  transcriptPath: string;
  messageHistory: Message[];
}
```

### 3. Claude Interview Agent
**Technology**: `@anthropic-ai/claude-agent-sdk`
**Responsibilities**:
- Load interview guide as system prompt
- Generate interviewer questions
- Process user responses
- Maintain conversation context
- Determine when to transition between blocks
- Generate final analysis

**Configuration**:
```typescript
const interviewAgent = query({
  systemPrompt: readFileSync('.claude/commands/deep-interview.md'),
  allowedTools: ['read_file', 'write_file', 'edit_file'],
  allowedDirectories: ['agents/deep-interview'],
  maxContextTokens: 100000,
  hooks: {
    onMessage: saveToTranscript,
    onToolCall: logToolUsage
  }
});
```

### 4. Storage Layer
**Transcript Storage**:
- Location: `agents/deep-interview/{name}_{profession}_{date}_{time}.md`
- Format: Markdown with structured sections
- Auto-save after each exchange

**Session Storage**:
- In-memory Map for active sessions
- Optional: Redis for persistence across restarts

## Data Flow

### 1. Interview Initialization
```
User: /start
Bot: "Добро пожаловать! Как вас зовут?"
User: "Елена"
Bot: "Кем вы работаете?"
User: "Маркетолог"
Bot: Creates session & transcript file
Bot: Begins interview introduction
```

### 2. Conversation Loop
```
User sends message
  ↓
Coordinator finds session
  ↓
Append to transcript
  ↓
Send to Claude Agent
  ↓
Claude generates response
  ↓
Append response to transcript
  ↓
Send to Telegram user
  ↓
Repeat
```

### 3. Interview Completion
```
Claude detects conclusion
  ↓
Generate analysis
  ↓
Save to transcript
  ↓
Send thank you to user
  ↓
Close session
  ↓
Notify user interview saved
```

## File Structure

```
interview-telegram-bot/
├── src/
│   ├── index.ts                 # Entry point
│   ├── bot/
│   │   ├── telegram-handler.ts  # Telegram bot logic
│   │   └── commands.ts          # Bot commands
│   ├── interview/
│   │   ├── coordinator.ts       # Session management
│   │   ├── claude-agent.ts      # Claude SDK integration
│   │   └── transcript-manager.ts # File operations
│   ├── storage/
│   │   ├── session-store.ts     # In-memory sessions
│   │   └── file-manager.ts      # Transcript file operations
│   └── types/
│       └── index.ts             # TypeScript interfaces
├── config/
│   ├── interview-guide.md       # Copy of deep-interview.md
│   └── bot-config.ts            # Configuration
├── agents/
│   └── deep-interview/          # Transcript storage
├── .env                         # Environment variables
├── package.json
└── tsconfig.json
```

## Key Features

### 1. Session Persistence
- Each Telegram chat maintains its own interview session
- Sessions survive bot restarts (if using Redis)
- Automatic cleanup of stale sessions

### 2. Real-time Transcript Saving
- Every message exchange immediately saved to file
- No data loss even if bot crashes
- Readable markdown format

### 3. Natural Conversation Flow
- Claude handles interview pacing
- Automatic block transitions
- Clarifying questions based on responses

### 4. Multi-user Support
- Multiple users can be interviewed simultaneously
- Each user has isolated session
- Concurrent conversation handling

### 5. Error Handling
- Network disconnection recovery
- Claude API error handling
- Transcript save verification
- User notification on errors

## Environment Variables

```bash
# Telegram Bot
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Claude API
ANTHROPIC_API_KEY=your_anthropic_api_key

# Storage
TRANSCRIPT_BASE_PATH=./agents/deep-interview
SESSION_TIMEOUT_MINUTES=60

# Optional: Redis
REDIS_URL=redis://localhost:6379
REDIS_ENABLED=false
```

## Bot Commands

### `/start`
- Initialize conversation
- Ask for name and profession
- Explain interview process

### `/interview`
- Start new interview (alias for /start)
- Can restart if previous interview incomplete

### `/stop`
- Gracefully end current interview
- Save current progress
- Thank user

### `/status`
- Show current interview progress
- Display which block is active
- Show elapsed time

### `/help`
- Display available commands
- Explain interview process

## Interview Flow Implementation

### Phase 1: Registration
```typescript
async function handleStart(chatId: number, userId: number) {
  await bot.sendMessage(chatId, "Добрый день! Как вас зовут?");
  sessionStore.setState(chatId, 'awaiting_name');
}

async function handleNameResponse(chatId: number, name: string) {
  await bot.sendMessage(chatId, "Кем вы работаете?");
  sessionStore.setName(chatId, name);
  sessionStore.setState(chatId, 'awaiting_profession');
}

async function handleProfessionResponse(chatId: number, profession: string) {
  sessionStore.setProfession(chatId, profession);

  // Create transcript file
  const transcriptPath = createTranscriptFile(name, profession);
  sessionStore.setTranscriptPath(chatId, transcriptPath);

  // Start interview
  await beginInterview(chatId);
}
```

### Phase 2: Interview Conduct
```typescript
async function handleUserMessage(chatId: number, message: string) {
  const session = sessionStore.get(chatId);

  // Save user response to transcript
  await appendToTranscript(session.transcriptPath, {
    role: 'user',
    content: message,
    name: session.userName
  });

  // Get Claude's response
  const stream = query({
    prompt: message,
    systemPrompt: interviewGuideContent,
    sessionId: chatId.toString(),
    hooks: {
      onMessage: async (msg) => {
        if (msg.role === 'assistant') {
          // Save Claude's response
          await appendToTranscript(session.transcriptPath, msg);

          // Send to Telegram
          await bot.sendMessage(chatId, msg.content);
        }
      }
    }
  });

  // Process stream
  for await (const msg of stream) {
    // Messages handled by hook
  }
}
```

### Phase 3: Completion
```typescript
async function handleInterviewEnd(chatId: number) {
  const session = sessionStore.get(chatId);

  // Add analysis to transcript
  await addAnalysisToTranscript(session.transcriptPath);

  // Thank user
  await bot.sendMessage(
    chatId,
    "Большое спасибо за ваше время и искренность! " +
    "Ваш опыт действительно ценен для нашего исследования."
  );

  // Clean up session
  sessionStore.remove(chatId);
}
```

## Technical Considerations

### 1. Rate Limiting
- Telegram: Max 30 messages/second
- Claude API: Respect rate limits
- Implement exponential backoff

### 2. Message Length
- Telegram: Max 4096 characters per message
- Split long Claude responses if needed
- Maintain conversation flow

### 3. Typing Indicators
- Show "typing..." while Claude is thinking
- Improves user experience
- Use `bot.sendChatAction(chatId, 'typing')`

### 4. Error Recovery
```typescript
try {
  const stream = query({ prompt: message });
  for await (const msg of stream) {
    // Process
  }
} catch (error) {
  await bot.sendMessage(
    chatId,
    "Извините, произошла техническая ошибка. Давайте продолжим..."
  );
  logger.error('Interview error:', error);
}
```

### 5. Context Window Management
- Monitor token usage
- Claude SDK handles automatic compaction
- Log warnings if approaching limits

## Deployment Options

### Development
```bash
npm run dev
# Runs locally with nodemon for hot reload
```

### Production
- **Option 1**: VPS (DigitalOcean, Linode)
  - Deploy with PM2
  - Nginx reverse proxy
  - SSL certificates

- **Option 2**: Serverless (AWS Lambda + API Gateway)
  - Use Telegram webhooks
  - Serverless framework
  - DynamoDB for sessions

- **Option 3**: Docker Container
  - Containerized deployment
  - Kubernetes orchestration
  - Scalable infrastructure

## Security Considerations

1. **API Keys**: Store in environment variables, never in code
2. **User Data**: Encrypt transcripts at rest
3. **Access Control**: Validate Telegram user IDs
4. **Rate Limiting**: Prevent abuse
5. **Input Validation**: Sanitize all user inputs

## Monitoring & Analytics

### Metrics to Track
- Active interview sessions
- Average interview duration
- Completion rate
- Claude API usage
- Error rates
- User engagement

### Logging
```typescript
logger.info('Interview started', {
  chatId,
  userName,
  profession,
  timestamp: new Date()
});

logger.info('Block transition', {
  chatId,
  from: 'intro',
  to: 'block1'
});

logger.info('Interview completed', {
  chatId,
  duration: session.duration,
  messageCount: session.messages.length
});
```

## Future Enhancements

1. **Multi-language Support**: Detect user language, adapt interview
2. **Voice Messages**: Transcribe audio responses
3. **Analytics Dashboard**: Visualize interview insights
4. **Export Options**: PDF, DOCX transcript formats
5. **Interview Templates**: Multiple interview types
6. **Scheduling**: Book interview sessions
7. **Reminders**: Follow-up notifications
8. **Admin Panel**: Manage interviews, view analytics
