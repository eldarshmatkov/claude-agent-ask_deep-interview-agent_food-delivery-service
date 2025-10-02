# Quick Start Guide - Claude Interview Bot

## 30-Second Setup

```bash
# 1. Install dependencies
yarn install

# 2. Set environment variables
cp .env.example .env
# Edit .env and add your API keys

# 3. Test the implementation
yarn dev
```

## Environment Variables

Create `.env` file:

```bash
# Required
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
ANTHROPIC_API_KEY=sk-ant-your_claude_api_key_here

# Optional
TRANSCRIPT_BASE_PATH=./agents/deep-interview
SESSION_TIMEOUT_MINUTES=60
BOT_POLLING_INTERVAL=1000
MAX_MESSAGE_LENGTH=4096
LOG_LEVEL=info
```

## Basic Usage

### Option 1: Use the Coordinator (Recommended)

```typescript
import { interviewCoordinator } from './src/interview';

// Initialize once at startup
await interviewCoordinator.initialize();

// Start registration
const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);

// Handle name
const professionPrompt = await interviewCoordinator.handleNameResponse(chatId, "Елена");

// Handle profession
const intro = await interviewCoordinator.handleProfessionResponse(chatId, "Маркетолог");

// Process messages
const response = await interviewCoordinator.processUserMessage(chatId, "Да, я пользуюсь доставкой");

// End interview
const farewell = await interviewCoordinator.endInterview(chatId);
```

### Option 2: Use Claude Agent Directly

```typescript
import { claudeAgent } from './src/interview/claude-agent';

await claudeAgent.initialize();

const intro = await claudeAgent.startInterview("session-1", "Иван", "Программист");
const reply = await claudeAgent.processMessage("session-1", "Я часто заказываю еду");
const analysis = await claudeAgent.endInterview("session-1");
```

## Telegram Bot Integration

```typescript
import TelegramBot from 'node-telegram-bot-api';
import { interviewCoordinator } from './src/interview';

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN!, { polling: true });

// Initialize
await interviewCoordinator.initialize();

// Handle /start
bot.onText(/\/start/, async (msg) => {
  const welcomeMsg = await interviewCoordinator.startRegistration(
    msg.chat.id,
    msg.from!.id
  );
  await bot.sendMessage(msg.chat.id, welcomeMsg);
});

// Handle messages
bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;

  const status = interviewCoordinator.getInterviewStatus(msg.chat.id);
  let response: string;

  switch (status.state) {
    case 'awaiting_name':
      response = await interviewCoordinator.handleNameResponse(msg.chat.id, msg.text);
      break;
    case 'awaiting_profession':
      response = await interviewCoordinator.handleProfessionResponse(msg.chat.id, msg.text);
      break;
    case 'active_interview':
      await bot.sendChatAction(msg.chat.id, 'typing');
      response = await interviewCoordinator.processUserMessage(msg.chat.id, msg.text);
      break;
    default:
      return;
  }

  await bot.sendMessage(msg.chat.id, response);
});

// Handle /stop
bot.onText(/\/stop/, async (msg) => {
  const farewell = await interviewCoordinator.endInterview(msg.chat.id);
  await bot.sendMessage(msg.chat.id, farewell);
});
```

## Project Structure

```
interview-agent/
├── src/
│   ├── interview/               # ← NEW: Claude Agent SDK integration
│   │   ├── claude-agent.ts     # Direct Claude API interface
│   │   ├── coordinator.ts      # Interview flow orchestration
│   │   ├── index.ts           # Module exports
│   │   ├── example-usage.ts   # Usage examples
│   │   └── README.md          # Module documentation
│   ├── storage/                # Existing storage layer
│   │   ├── session-store.ts
│   │   └── file-manager.ts
│   └── types/
│       └── index.ts
├── config/
│   ├── interview-guide.md      # Interview system prompt
│   └── bot-config.ts
├── agents/deep-interview/       # Generated transcripts
├── docs/
│   ├── telegram-interview-bot-architecture.md
│   ├── agent-sdk/typescript-sdk.md
│   └── claude-agent-implementation.md  # ← Implementation guide
├── package.json
├── .env                        # Your secrets (gitignored)
└── IMPLEMENTATION_SUMMARY.md   # ← What was built
```

## Key Files

### Implementation
- **`src/interview/claude-agent.ts`** - Claude SDK integration (464 lines)
- **`src/interview/coordinator.ts`** - Interview orchestration (534 lines)

### Documentation
- **`IMPLEMENTATION_SUMMARY.md`** - Complete implementation overview
- **`docs/claude-agent-implementation.md`** - Detailed technical guide
- **`src/interview/README.md`** - Module API reference

### Examples
- **`src/interview/example-usage.ts`** - 5 working examples

## Testing

### Run Examples

```bash
# Edit example-usage.ts and uncomment examples you want to run
ts-node src/interview/example-usage.ts
```

### Test with Telegram

1. Create bot with [@BotFather](https://t.me/botfather)
2. Get bot token
3. Add to `.env`
4. Run bot: `yarn dev`
5. Chat with your bot

## Common Commands

```bash
# Development
yarn dev              # Run with hot reload

# Build
yarn build           # Compile TypeScript

# Production
yarn start           # Run compiled code

# Type checking
yarn type-check      # Check TypeScript types
```

## Status Check

```typescript
// Get interview status
const status = interviewCoordinator.getInterviewStatus(chatId);
console.log(status);
// {
//   active: true,
//   state: 'active_interview',
//   currentBlock: 'block2',
//   messageCount: 12,
//   duration: '15м'
// }

// Get statistics
const stats = interviewCoordinator.getStatistics();
console.log(stats);
// {
//   activeSessions: 5,
//   claudeSessions: 5,
//   claudeStats: { totalMessages: 150, averageMessagesPerSession: 30 }
// }
```

## Error Handling

```typescript
try {
  const response = await interviewCoordinator.processUserMessage(chatId, message);
  await bot.sendMessage(chatId, response);
} catch (error) {
  console.error('Error:', error);
  await bot.sendMessage(chatId, 'Извините, произошла техническая ошибка.');
}
```

## Session Cleanup

```typescript
// Clean up old sessions (run periodically)
setInterval(() => {
  const cleaned = interviewCoordinator.cleanupStaleSessions(60);
  console.log(`Cleaned up ${cleaned} stale sessions`);
}, 60 * 60 * 1000); // Every hour
```

## Transcript Files

Location: `agents/deep-interview/`

Format: `{Name}_{Profession}_{Date}_{Time}.md`

Example: `Елена_Маркетолог_2025-10-02_14-30.md`

## API Costs

Claude 3.5 Sonnet (approximate):
- **Per interview**: $0.10-0.15
- **30 exchanges**: ~15K input + ~5K output tokens
- **100 interviews**: ~$10-15

## Troubleshooting

### "ClaudeInterviewAgent is not initialized"
→ Call `await interviewCoordinator.initialize()` first

### "Session not found"
→ User needs to `/start` again

### Rate limit errors
→ Wait a moment, Claude API has rate limits

### Transcript not saving
→ Check `TRANSCRIPT_BASE_PATH` directory exists and is writable

## Resources

- **Implementation Guide**: `docs/claude-agent-implementation.md`
- **Module README**: `src/interview/README.md`
- **Architecture**: `docs/telegram-interview-bot-architecture.md`
- **SDK Docs**: `docs/agent-sdk/typescript-sdk.md`
- **Examples**: `src/interview/example-usage.ts`

## Next Steps

1. ✅ **Claude integration** - DONE
2. 🔄 **Telegram bot handler** - Create `src/bot/telegram-handler.ts`
3. 🔄 **Main entry point** - Create `src/index.ts`
4. 🔄 **Testing** - Test with real bot
5. 🔄 **Deployment** - Deploy to production

## Support

Check these in order:
1. This quick start guide
2. `IMPLEMENTATION_SUMMARY.md`
3. `src/interview/README.md`
4. `docs/claude-agent-implementation.md`
5. Example code in `src/interview/example-usage.ts`

---

**Ready to build your interview bot!** 🚀
