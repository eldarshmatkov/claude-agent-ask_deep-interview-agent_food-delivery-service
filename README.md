# Telegram Deep Interview Bot

A Telegram bot that conducts professional deep interviews about food delivery services using Claude Agent SDK, following the structured interview guide from Assignment 3.

## Project Structure

```
interview-agent/
├── src/                          # Source code
│   ├── index.ts                  # Entry point (to be created)
│   ├── bot/                      # Telegram bot handlers
│   │   ├── telegram-handler.ts   # Main bot logic (to be created)
│   │   └── commands.ts           # Bot commands (to be created)
│   ├── interview/                # Interview management
│   │   ├── coordinator.ts        # Session management (to be created)
│   │   ├── claude-agent.ts       # Claude SDK integration (to be created)
│   │   └── transcript-manager.ts # File operations (to be created)
│   ├── storage/                  # Storage layer
│   │   ├── session-store.ts      # In-memory sessions (to be created)
│   │   └── file-manager.ts       # Transcript file operations (to be created)
│   └── types/                    # TypeScript definitions
│       └── index.ts              # Type interfaces
├── config/                       # Configuration
│   ├── bot-config.ts             # Bot configuration
│   └── interview-guide.md        # Interview guide (copied)
├── agents/                       # Interview data
│   └── deep-interview/           # Transcript storage
│       └── .gitkeep              # Directory placeholder
├── .env.template                 # Environment variables template
├── .gitignore                    # Git ignore rules
├── package.json                  # Project metadata & dependencies
└── tsconfig.json                 # TypeScript configuration
```

## Setup

### 1. Install Dependencies

Dependencies are already installed. If you need to reinstall:

```bash
yarn install
```

### 2. Configure Environment

Create a `.env` file from the template:

```bash
cp .env.template .env
```

Edit `.env` and add your API keys:

```bash
# Required
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Optional (defaults are fine for development)
TRANSCRIPT_BASE_PATH=./agents/deep-interview
SESSION_TIMEOUT_MINUTES=60
BOT_POLLING_INTERVAL=1000
MAX_MESSAGE_LENGTH=4096
LOG_LEVEL=info
```

### 3. Get Telegram Bot Token

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` command
3. Follow the instructions to create your bot
4. Copy the bot token and add it to `.env`

### 4. Get Anthropic API Key

1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Create an account or sign in
3. Navigate to API Keys section
4. Create a new API key
5. Copy the key and add it to `.env`

## Development

### Available Scripts

```bash
# Development mode with hot reload
yarn dev

# Build TypeScript to JavaScript
yarn build

# Run production build
yarn start

# Type check without building
yarn type-check
```

## Dependencies

### Production
- `@anthropic-ai/claude-agent-sdk` - Claude AI agent integration
- `node-telegram-bot-api` - Telegram bot API wrapper
- `dotenv` - Environment variables management

### Development
- `typescript` - TypeScript compiler
- `@types/node` - Node.js type definitions
- `@types/node-telegram-bot-api` - Telegram bot API types
- `ts-node` - TypeScript execution for Node.js
- `nodemon` - Auto-restart on file changes

## Next Steps

To complete the implementation, you need to create the following files:

### 1. Entry Point
- [ ] `src/index.ts` - Initialize bot and start polling

### 2. Bot Handlers
- [ ] `src/bot/telegram-handler.ts` - Handle incoming messages and commands
- [ ] `src/bot/commands.ts` - Implement bot commands (/start, /stop, /status, /help)

### 3. Interview Management
- [ ] `src/interview/coordinator.ts` - Manage interview sessions and lifecycle
- [ ] `src/interview/claude-agent.ts` - Integrate with Claude Agent SDK
- [ ] `src/interview/transcript-manager.ts` - Handle transcript file operations

### 4. Storage Layer
- [ ] `src/storage/session-store.ts` - In-memory session storage
- [ ] `src/storage/file-manager.ts` - File system operations for transcripts

## Architecture

See [docs/telegram-interview-bot-architecture.md](docs/telegram-interview-bot-architecture.md) for detailed architecture documentation.

## Interview Flow

1. **User sends /start**
   - Bot asks for name and profession
   - Creates interview session
   - Initializes transcript file

2. **Interview Conduct**
   - Claude Agent follows interview guide
   - Questions organized in 6 blocks (intro → block1-4 → conclusion)
   - Real-time transcript saving
   - Natural conversation flow

3. **Interview Completion**
   - Final analysis generated
   - Thank you message sent
   - Session cleaned up
   - Transcript saved

## Bot Commands

- `/start` - Begin new interview
- `/interview` - Alias for /start
- `/stop` - Gracefully end current interview
- `/status` - Show interview progress
- `/help` - Display available commands

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TELEGRAM_BOT_TOKEN` | Yes | - | Telegram bot token from @BotFather |
| `ANTHROPIC_API_KEY` | Yes | - | Anthropic API key |
| `TRANSCRIPT_BASE_PATH` | No | `./agents/deep-interview` | Where to store transcripts |
| `SESSION_TIMEOUT_MINUTES` | No | `60` | Session inactivity timeout |
| `BOT_POLLING_INTERVAL` | No | `1000` | Polling interval in ms |
| `MAX_MESSAGE_LENGTH` | No | `4096` | Telegram message length limit |
| `LOG_LEVEL` | No | `info` | Logging level (debug/info/warn/error) |

## License

MIT
