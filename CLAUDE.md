# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Product Marketing course repository** from Yandex Practicum (YaPraktikum) focused on learning Product Marketing Manager skills. The repository contains educational materials, practical assignments, and course-related documentation in Russian.

## Repository Structure

The main content is organized under the `Product Marketing/` directory:

```
Product Marketing/
├── Спринт 1/                    # Sprint 1 materials
│   ├── CoursePaper/             # Course paper assignments
│   │   ├── Практическая работа/ # Practical work assignments
│   │   └── Prompts for Tasks.md # Prompts used for tasks
│   └── Тема X.X *.md            # Topic materials (numbered lessons)
├── tasks.md                     # Task tracking and study schedule
├── Hacks.md                     # Tips and tricks
└── Perplexity-MCP-Setup-README.md
```

## Key Educational Components

### Sprint 1 Focus Areas
The first sprint covers foundational Product Marketing research skills:

1. **Market Analysis** - Learning to analyze market capacity (TAM/SAM/SOM), market volume, and market share
2. **Competitor Analysis** - Identifying and profiling key competitors, creating competitive maps
3. **Trend Analysis** - PEST analysis (Political, Economic, Social, Technological factors)
4. **Research Methods** - Surveys, focus groups, mystery shopping, JTBD framework
5. **Deep Interviews** - Conducting and analyzing customer interviews

### Practical Assignment Structure

The course includes a real-world case study for MishkaEats (fictional food delivery startup):
- **Assignment 1**: Market and competitor analysis
- **Assignment 2**: Mystery shopper technical specification
- **Assignment 3**: Interview guide creation
- **Assignment 4**: Conducting deep interviews (video recorded)
- **Assignment 5**: Interview results analysis

Interview transcripts with 5 different personas are provided in the practical work file.

## Study Schedule

Recommended 3-week sprint timeline:
- **Week 1**: Read all materials, start market analysis assignment
- **Week 2**: Create interview plan, conduct interviews, submit to reviewer
- **Week 3**: Receive feedback and make corrections

## Working with This Repository

This repository now contains **both educational materials AND a production Node.js application**:

### Educational Materials (Product Marketing/)
- Educational materials in Markdown format
- Study progress tracking
- Assignment templates and submissions
- Research and interview documentation

### Telegram Interview Bot (Root)
A production-ready Node.js/TypeScript application that conducts deep interviews via Telegram using Claude Agent SDK.

**Tech Stack:**
- Node.js + TypeScript
- Claude Agent SDK (@anthropic-ai/claude-agent-sdk)
- Telegram Bot API (node-telegram-bot-api)
- Yarn package manager

**Key Commands:**
```bash
yarn install       # Install dependencies

# Original Implementation (Multi-Layer)
yarn dev           # Development with hot reload
yarn build         # Compile TypeScript
yarn start         # Run production build

# Simplified Implementation (Single-File)
yarn dev:simple    # Development with simplified bot
yarn build:simple  # Compile simplified bot
yarn start:simple  # Run simplified bot

yarn type-check    # Type checking
```

**Project Structure:**
```
src/
├── bot/              # Telegram bot handlers (original)
├── interview/        # Interview coordinator & Claude integration (original)
├── storage/          # Session and file management (original)
├── types/            # TypeScript definitions
├── index.ts          # Main entry point (original multi-layer)
├── bot-simple.ts     # Simplified single-file implementation
└── index-simple.ts   # Entry point for simplified version
config/               # Configuration files
agents/deep-interview/ # Interview transcripts storage
docs/                 # Technical documentation
```

## Important Context

- All materials are in **Russian language**
- The course is from **Yandex Practicum** educational platform
- Students work in groups for interview assignments
- Work is submitted via Google Docs with reviewer comments
- The course teaches practical Product Marketing Manager skills through case studies

## File Naming Conventions

- Topic files: `Тема X.X [Topic Name].md` (numbered by topic and subtopic)
- Assignments: `Задание X — [Assignment Name].md`
- Summary files: `Summary - [Source].md`
- Supporting materials: `Приложение X.X - [Name].md`

## Custom Slash Commands

### `/deep-interview`
**Purpose**: Conducts a professional deep interview (глубинное интервью) about food delivery services following the structured interview guide from Assignment 3.

**What it does**:
- Acts as an experienced UX researcher/moderator
- Follows the 3-part interview structure (Introduction → Content Blocks → Conclusion)
- Asks clarifying questions and probes deeper into responses
- Maintains neutrality and active listening principles
- Adapts questions based on user responses
- Saves interview transcript and generates insights

**Interview Structure**:
1. **Introduction (8-10 min)** - Building rapport, explaining rules, getting to know respondent
2. **Content Blocks (25-30 min)**:
   - Block 1: Service usage experience
   - Block 2: Needs and motivations
   - Block 3: What works well (satisfaction)
   - Block 4: Problems and frustrations (pain points)
3. **Conclusion (5-7 min)** - Summary questions and thanks

**Key Features**:
- Uses open-ended questions ("что", "как" starters)
- Probes for specific examples and stories
- Avoids leading questions and maintains neutrality
- Handles sensitive topics appropriately
- Provides summary insights at the end
- Offers to save full transcript for analysis

**Usage**: Simply run `/deep-interview` to begin a practice interview session for Assignment 4 preparation.

## Telegram Interview Bot Application

### Overview
A production-ready Telegram bot that conducts professional deep interviews about food delivery services using Claude's AI capabilities. The bot automates the interview process from Assignment 4, making it accessible via Telegram for real user research.

**Two Implementations Available:**
1. **Original Multi-Layer Architecture** (`src/index.ts`) - Full-featured production version with separate layers
2. **Simplified Single-File** (`src/bot-simple.ts`) - Streamlined version with direct Claude SDK usage (69% less code)

### Architecture Components

#### 1. Storage Layer (`src/storage/`)
- **SessionStore**: In-memory session management with auto-cleanup
- **FileManager**: Transcript file operations with unique timestamp-based filenames
- Each interview creates a new file: `{name}_{profession}_{date}_{time}.md`

#### 2. Interview Management (`src/interview/`)
- **ClaudeInterviewAgent**: Claude Agent SDK integration for AI-powered interviews
- **InterviewCoordinator**: State machine managing interview lifecycle
- **States**: idle → awaiting_name → awaiting_profession → active_interview → completed

#### 3. Bot Handlers (`src/bot/`)
- **TelegramBotHandler**: Message routing, typing indicators, long message splitting
- **Commands**: `/start`, `/interview`, `/stop`, `/status`, `/help`
- Supports unlimited concurrent users with isolated sessions

### Environment Configuration

Required environment variables (create `.env` from `.env.template`):
```bash
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
ANTHROPIC_API_KEY=your_anthropic_api_key
```

Optional (with defaults):
```bash
SESSION_TIMEOUT_MINUTES=60
BOT_POLLING_INTERVAL=1000
MAX_MESSAGE_LENGTH=4096
TRANSCRIPT_BASE_PATH=./agents/deep-interview
```

### Getting API Keys

1. **Telegram Bot Token**:
   - Message [@BotFather](https://t.me/botfather) on Telegram
   - Send `/newbot` and follow instructions
   - Copy the token provided

2. **Anthropic API Key**:
   - Visit [console.anthropic.com](https://console.anthropic.com/)
   - Create account and generate API key
   - Copy the key

### Running the Bot

**Development:**
```bash
# Setup
cp .env.template .env
# Edit .env with your tokens
yarn install

# Run
yarn dev
```

**Production:**
```bash
yarn build
yarn start
```

### How It Works

1. User starts conversation with `/start` on Telegram
2. Bot asks for name and profession
3. Creates unique transcript file in `agents/deep-interview/`
4. Claude conducts structured interview following the guide
5. Every message exchange is saved to transcript in real-time
6. Interview concludes naturally or with `/stop` command
7. Final analysis appended to transcript
8. User can start new interview anytime

### Key Features

- ✅ **AI-Powered**: Uses Claude Agent SDK for intelligent interviewing
- ✅ **Real-time Saving**: Every exchange immediately persisted to markdown
- ✅ **Multi-user**: Handles unlimited concurrent interviews
- ✅ **State Management**: Robust state machine with error recovery
- ✅ **UX Optimized**: Typing indicators, message splitting, graceful errors
- ✅ **Production Ready**: Comprehensive logging, monitoring, graceful shutdown
- ✅ **Type Safe**: Full TypeScript implementation

### Documentation

Comprehensive guides available in `docs/`:
- `telegram-interview-bot-architecture.md` - System architecture
- `agent-sdk/` - Claude Agent SDK documentation
- `bot-implementation-guide.md` - Implementation details
- `claude-agent-implementation.md` - Claude integration patterns
- `telegram-api-patterns.md` - Telegram API best practices

Quick references:
- `QUICK_START.md` - 30-second setup guide
- `IMPLEMENTATION_SUMMARY.md` - What was built
- `IMPLEMENTATION_CHECKLIST.md` - Testing checklist

### Architecture Comparison

**Original Implementation** (9 files, ~2,656 lines):
- Multi-layer architecture with separation of concerns
- ClaudeInterviewAgent wrapper class
- InterviewCoordinator orchestration layer
- Separate SessionStore and FileManager classes
- Comprehensive type system
- Best for: Large teams, complex features, production at scale

**Simplified Implementation** (1 file, ~777 lines):
- Single-file design with direct Claude SDK usage
- Inline file operations
- Simple Map-based session management
- String-based conversation history
- 69% less code, 88% fewer files
- Best for: Getting started, prototyping, learning, single developers

Both implementations provide identical functionality and user experience.

### Integration with Course Materials

The bot implements the interview guide from:
- `.claude/commands/deep-interview.md` (Claude Code slash command)
- `config/interview-guide.md` (Bot configuration)
- `Product Marketing/Спринт 1/CoursePaper/.../Задание 3` (Assignment 3)

This allows practicing Assignment 4 (conducting interviews) via Telegram with real users.
- Always use yarn, when handling node packages