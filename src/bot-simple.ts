/**
 * Simplified Single-File Telegram Interview Bot
 *
 * This is a streamlined implementation that removes the complex multi-layer
 * architecture in favor of direct Claude Agent SDK usage with slash commands.
 *
 * Features:
 * - Uses /deep-interview slash command programmatically (no separate guide loading)
 * - Direct Claude SDK integration (no wrapper classes)
 * - Simple Map-based session management
 * - Inline file operations
 * - Same interview flow and transcript format
 * - Multi-user support with isolated sessions
 */

import TelegramBot from 'node-telegram-bot-api';
import { query } from '@anthropic-ai/claude-agent-sdk';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// ============================================================================
// TYPES
// ============================================================================

interface SimpleSession {
  chatId: number;
  userId: number;
  state: 'awaiting_name' | 'awaiting_profession' | 'active' | 'completed';
  name?: string;
  profession?: string;
  transcriptPath?: string;
  conversationHistory: string; // Simple string concatenation
  startTime: Date;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN!,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY!,
  transcriptBasePath: process.env.TRANSCRIPT_BASE_PATH || './agents/deep-interview',
  sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES || '60', 10),
  pollingInterval: parseInt(process.env.BOT_POLLING_INTERVAL || '1000', 10),
  maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '4096', 10),
};

// Validate required config
if (!CONFIG.telegramBotToken) {
  throw new Error('TELEGRAM_BOT_TOKEN is required');
}
if (!CONFIG.anthropicApiKey) {
  throw new Error('ANTHROPIC_API_KEY is required');
}

// ============================================================================
// GLOBAL STATE
// ============================================================================

// Session storage - simple Map
const sessions = new Map<number, SimpleSession>();

// ============================================================================
// FILE OPERATIONS
// ============================================================================

/**
 * Ensure transcript directory exists
 */
async function ensureTranscriptDirectory(): Promise<void> {
  try {
    await fs.access(CONFIG.transcriptBasePath);
  } catch {
    await fs.mkdir(CONFIG.transcriptBasePath, { recursive: true });
    console.log('[FileOps] Created transcript directory:', CONFIG.transcriptBasePath);
  }
}

/**
 * Format timestamp for filename: YYYY-MM-DD_HH-MM
 */
function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}`;
}

/**
 * Format date for transcript header: YYYY-MM-DD
 */
function formatDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Format time for transcript header: HH:MM
 */
function formatTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Sanitize string for filename
 */
function sanitizeFilename(str: string): string {
  return str
    .replace(/[\/\\:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .trim();
}

/**
 * Create a new transcript file
 */
async function createTranscriptFile(name: string, profession: string): Promise<string> {
  await ensureTranscriptDirectory();

  const now = new Date();
  const timestamp = formatTimestamp(now);
  const sanitizedName = sanitizeFilename(name);
  const sanitizedProfession = sanitizeFilename(profession);

  const filename = `${sanitizedName}_${sanitizedProfession}_${timestamp}.md`;
  const filePath = path.join(CONFIG.transcriptBasePath, filename);

  const header = `# Глубинное интервью: Исследование сервисов доставки еды

**Респондент**: ${name}
**Профессия**: ${profession}
**Дата**: ${formatDate(now)}
**Время начала**: ${formatTime(now)}

---

## Вводная часть

`;

  await fs.writeFile(filePath, header, 'utf-8');
  console.log('[FileOps] Created transcript:', filePath);

  return filePath;
}

/**
 * Append message to transcript
 */
async function appendToTranscript(
  filePath: string,
  role: 'user' | 'assistant',
  content: string,
  userName?: string
): Promise<void> {
  let formattedMessage = '';

  if (role === 'assistant') {
    formattedMessage = `**Интервьюер**: ${content}\n\n`;
  } else {
    const displayName = userName || 'Респондент';
    formattedMessage = `**${displayName}**: ${content}\n\n`;
  }

  await fs.appendFile(filePath, formattedMessage, 'utf-8');
}

/**
 * Add final analysis to transcript
 */
async function addAnalysisToTranscript(filePath: string, analysis: string): Promise<void> {
  const now = new Date();
  const endTime = formatTime(now);

  const analysisSection = `---

## Анализ и выводы

**Время завершения**: ${endTime}

${analysis}

---

*Интервью завершено. Благодарим за участие!*
`;

  await fs.appendFile(filePath, analysisSection, 'utf-8');
  console.log('[FileOps] Added analysis to transcript');
}

// ============================================================================
// CLAUDE AGENT SDK INTEGRATION
// ============================================================================

/**
 * Query Claude directly using the Agent SDK with /deep-interview slash command
 */
async function queryClaude(conversationPrompt: string): Promise<string> {
  console.log('[Claude] Querying with prompt length:', conversationPrompt.length);

  // Invoke the /deep-interview slash command with the conversation context
  const stream = query({
    prompt: `/deep-interview\n\n${conversationPrompt}`,
    options: {
      model: 'claude-sonnet-4-5-20250929',
      maxTurns: 10, // Allow multi-turn conversation
      allowedTools: ['Read', 'Write', 'Edit', 'Bash'], // Enable file operations and bash
      cwd: path.resolve(CONFIG.transcriptBasePath), // Set working directory to transcript folder
      additionalDirectories: [CONFIG.transcriptBasePath], // Allow access to transcript directory
    },
  });

  let fullResponse = '';

  for await (const message of stream) {
    if (message.type === 'assistant') {
      const textContent = message.message.content
        .filter((c: any) => c.type === 'text')
        .map((c: any) => c.text)
        .join('');

      if (textContent) {
        fullResponse += textContent;
      }
    }
  }

  console.log('[Claude] Response length:', fullResponse.length);
  return fullResponse;
}

/**
 * Start interview - get initial greeting from Claude via /deep-interview command
 */
async function startInterview(name: string, profession: string): Promise<string> {
  const initialPrompt = `The respondent has provided their information:
Name: ${name}
Profession: ${profession}

Now begin the interview introduction as specified in your instructions.`;

  return await queryClaude(initialPrompt);
}

/**
 * Process user message during interview
 */
async function processInterviewMessage(session: SimpleSession, userMessage: string): Promise<string> {
  // Add user message to conversation history
  session.conversationHistory += `Respondent: ${userMessage}\n\n`;

  // Build prompt with full context
  const prompt = session.conversationHistory + 'Please respond as the interviewer, following the interview guide structure.';

  // Get Claude's response
  const response = await queryClaude(prompt);

  // Add assistant response to conversation history
  session.conversationHistory += `${response}\n\n`;

  return response;
}

// ============================================================================
// SESSION MANAGEMENT
// ============================================================================

/**
 * Create a new session
 */
function createSession(chatId: number, userId: number): SimpleSession {
  const session: SimpleSession = {
    chatId,
    userId,
    state: 'awaiting_name',
    conversationHistory: '',
    startTime: new Date(),
  };

  sessions.set(chatId, session);
  console.log('[Session] Created new session:', chatId);

  return session;
}

/**
 * Get session
 */
function getSession(chatId: number): SimpleSession | undefined {
  return sessions.get(chatId);
}

/**
 * Remove session
 */
function removeSession(chatId: number): void {
  sessions.delete(chatId);
  console.log('[Session] Removed session:', chatId);
}

/**
 * Cleanup stale sessions
 */
function cleanupStaleSessions(): number {
  const now = new Date();
  let cleanedCount = 0;

  for (const [chatId, session] of Array.from(sessions.entries())) {
    const ageMinutes = (now.getTime() - session.startTime.getTime()) / (1000 * 60);

    if (ageMinutes > CONFIG.sessionTimeoutMinutes) {
      sessions.delete(chatId);
      cleanedCount++;
      console.log('[Session] Cleaned up stale session:', chatId, 'Age:', Math.round(ageMinutes), 'min');
    }
  }

  if (cleanedCount > 0) {
    console.log('[Session] Cleanup completed. Removed:', cleanedCount, 'Remaining:', sessions.size);
  }

  return cleanedCount;
}

// ============================================================================
// TELEGRAM BOT HANDLERS
// ============================================================================

/**
 * Split long messages for Telegram
 */
async function sendLongMessage(bot: TelegramBot, chatId: number, text: string): Promise<void> {
  const maxLength = CONFIG.maxMessageLength;

  if (text.length <= maxLength) {
    await bot.sendMessage(chatId, text);
    return;
  }

  // Split by paragraphs
  const paragraphs = text.split('\n\n');
  let currentChunk = '';
  const chunks: string[] = [];

  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length <= maxLength - 10) {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = paragraph;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  // Send chunks with delays
  for (let i = 0; i < chunks.length; i++) {
    await bot.sendMessage(chatId, chunks[i]);
    if (i < chunks.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
      await bot.sendChatAction(chatId, 'typing');
    }
  }
}

/**
 * Handle /start command
 */
async function handleStartCommand(bot: TelegramBot, chatId: number, userId: number): Promise<void> {
  console.log('[Bot] /start command:', chatId);

  // Remove existing session if any
  const existingSession = getSession(chatId);
  if (existingSession) {
    removeSession(chatId);
  }

  // Create new session
  createSession(chatId, userId);

  await bot.sendMessage(chatId, 'Добрый день! Как вас зовут?');
}

/**
 * Handle /stop command
 */
async function handleStopCommand(bot: TelegramBot, chatId: number): Promise<void> {
  console.log('[Bot] /stop command:', chatId);

  const session = getSession(chatId);
  if (!session) {
    await bot.sendMessage(chatId, 'У вас нет активного интервью.');
    return;
  }

  // Add cancellation note to transcript if exists
  if (session.transcriptPath) {
    try {
      await addAnalysisToTranscript(
        session.transcriptPath,
        'Интервью было прервано пользователем.'
      );
    } catch (error) {
      console.error('[Bot] Failed to add cancellation note:', error);
    }
  }

  removeSession(chatId);
  await bot.sendMessage(chatId, 'Интервью прервано. Спасибо за ваше время!');
}

/**
 * Handle /status command
 */
async function handleStatusCommand(bot: TelegramBot, chatId: number): Promise<void> {
  console.log('[Bot] /status command:', chatId);

  const session = getSession(chatId);
  if (!session) {
    await bot.sendMessage(chatId, 'У вас нет активного интервью. Используйте /start для начала.');
    return;
  }

  const duration = Math.floor((new Date().getTime() - session.startTime.getTime()) / (1000 * 60));
  const statusMessage = `📊 Статус интервью:

👤 Имя: ${session.name || 'не указано'}
💼 Профессия: ${session.profession || 'не указано'}
🔄 Состояние: ${getStateLabel(session.state)}
⏱ Длительность: ${duration} мин
`;

  await bot.sendMessage(chatId, statusMessage);
}

/**
 * Get human-readable state label
 */
function getStateLabel(state: SimpleSession['state']): string {
  switch (state) {
    case 'awaiting_name': return 'Ожидание имени';
    case 'awaiting_profession': return 'Ожидание профессии';
    case 'active': return 'Активное интервью';
    case 'completed': return 'Завершено';
  }
}

/**
 * Handle /help command
 */
async function handleHelpCommand(bot: TelegramBot, chatId: number): Promise<void> {
  console.log('[Bot] /help command:', chatId);

  const helpMessage = `📋 Доступные команды:

/start - Начать новое интервью
/stop - Завершить текущее интервью
/status - Показать статус интервью
/help - Показать эту справку

ℹ️ Этот бот проводит профессиональное глубинное интервью о сервисах доставки еды.

Интервью состоит из нескольких блоков:
1. Вводная часть (знакомство)
2. Опыт использования сервисов
3. Потребности и мотивация
4. Что работает хорошо
5. Проблемы и боли

Ваши ответы записываются в транскрипт для дальнейшего анализа.`;

  await bot.sendMessage(chatId, helpMessage);
}

/**
 * Handle name input
 */
async function handleNameInput(bot: TelegramBot, chatId: number, name: string): Promise<void> {
  console.log('[Bot] Name input:', chatId, name);

  const session = getSession(chatId);
  if (!session) return;

  session.name = name;
  session.state = 'awaiting_profession';

  await bot.sendMessage(chatId, 'Спасибо! Кем вы работаете?');
}

/**
 * Handle profession input and start interview
 */
async function handleProfessionInput(bot: TelegramBot, chatId: number, profession: string): Promise<void> {
  console.log('[Bot] Profession input:', chatId, profession);

  const session = getSession(chatId);
  if (!session || !session.name) return;

  await bot.sendChatAction(chatId, 'typing');

  try {
    session.profession = profession;

    // Create transcript file
    const transcriptPath = await createTranscriptFile(session.name, profession);
    session.transcriptPath = transcriptPath;

    // Get initial greeting from Claude
    const greeting = await startInterview(session.name, profession);

    // Save greeting to conversation history
    session.conversationHistory = `Interviewer: ${greeting}\n\n`;

    // Save greeting to transcript
    await appendToTranscript(transcriptPath, 'assistant', greeting);

    // Update state
    session.state = 'active';

    // Send greeting to user
    await sendLongMessage(bot, chatId, greeting);

    console.log('[Bot] Interview started successfully:', chatId);
  } catch (error) {
    console.error('[Bot] Failed to start interview:', error);
    await bot.sendMessage(
      chatId,
      'Извините, произошла ошибка при запуске интервью. Попробуйте снова с /start'
    );
  }
}

/**
 * Handle message during active interview
 */
async function handleInterviewMessage(bot: TelegramBot, chatId: number, message: string): Promise<void> {
  console.log('[Bot] Interview message:', chatId, 'Length:', message.length);

  const session = getSession(chatId);
  if (!session || !session.transcriptPath) return;

  await bot.sendChatAction(chatId, 'typing');

  try {
    // Save user message to transcript
    await appendToTranscript(session.transcriptPath, 'user', message, session.name);

    // Get response from Claude
    const response = await processInterviewMessage(session, message);

    // Save response to transcript
    await appendToTranscript(session.transcriptPath, 'assistant', response);

    // Send response to user
    await sendLongMessage(bot, chatId, response);

    console.log('[Bot] Interview message processed successfully:', chatId);
  } catch (error) {
    console.error('[Bot] Failed to process interview message:', error);
    await bot.sendMessage(
      chatId,
      'Извините, произошла техническая ошибка. Давайте продолжим интервью - пожалуйста, повторите ваш последний ответ.'
    );
  }
}

/**
 * Handle regular message (route based on state)
 */
async function handleMessage(bot: TelegramBot, msg: TelegramBot.Message): Promise<void> {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const text = msg.text;

  if (!userId || !text) return;

  // Skip commands
  if (text.startsWith('/')) return;

  const session = getSession(chatId);

  if (!session) {
    await bot.sendMessage(chatId, 'Пожалуйста, используйте /start чтобы начать интервью.');
    return;
  }

  switch (session.state) {
    case 'awaiting_name':
      await handleNameInput(bot, chatId, text);
      break;

    case 'awaiting_profession':
      await handleProfessionInput(bot, chatId, text);
      break;

    case 'active':
      await handleInterviewMessage(bot, chatId, text);
      break;

    case 'completed':
      await bot.sendMessage(
        chatId,
        'Интервью завершено. Используйте /start для начала нового интервью.'
      );
      break;
  }
}

// ============================================================================
// BOT SETUP
// ============================================================================

/**
 * Setup bot commands menu
 */
async function setupBotCommands(bot: TelegramBot): Promise<void> {
  await bot.setMyCommands([
    { command: 'start', description: 'Начать новое интервью' },
    { command: 'stop', description: 'Завершить текущее интервью' },
    { command: 'status', description: 'Показать статус интервью' },
    { command: 'help', description: 'Показать помощь' },
  ]);

  console.log('[Bot] Commands menu configured');
}

/**
 * Initialize and start the bot
 */
async function initializeBot(): Promise<TelegramBot> {
  console.log('[Init] Initializing bot...');

  // Ensure transcript directory exists
  await ensureTranscriptDirectory();

  // Create bot instance
  const bot: TelegramBot = new TelegramBot(CONFIG.telegramBotToken, {
    polling: {
      interval: CONFIG.pollingInterval,
      autoStart: false,
    },
  });

  // Setup command listeners
  bot.onText(/\/start/, async (msg: TelegramBot.Message) => {
    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    if (userId) {
      await handleStartCommand(bot, chatId, userId);
    }
  });

  bot.onText(/\/stop/, async (msg: TelegramBot.Message) => {
    await handleStopCommand(bot, msg.chat.id);
  });

  bot.onText(/\/status/, async (msg: TelegramBot.Message) => {
    await handleStatusCommand(bot, msg.chat.id);
  });

  bot.onText(/\/help/, async (msg: TelegramBot.Message) => {
    await handleHelpCommand(bot, msg.chat.id);
  });

  // Setup message listener
  bot.on('message', async (msg: TelegramBot.Message) => {
    await handleMessage(bot, msg);
  });

  // Setup error handlers
  bot.on('polling_error', (error: Error) => {
    console.error('[Bot] Polling error:', error.message);
  });

  bot.on('error', (error: Error) => {
    console.error('[Bot] Bot error:', error.message);
  });

  // Setup bot commands menu
  await setupBotCommands(bot);

  // Start polling
  await bot.startPolling();

  // Get bot info
  const botInfo = await bot.getMe();
  console.log('[Bot] Bot started:', {
    id: botInfo.id,
    username: botInfo.username,
    name: botInfo.first_name,
  });

  return bot;
}

// ============================================================================
// MAIN
// ============================================================================

async function main(): Promise<void> {
  console.log('='.repeat(60));
  console.log('Telegram Deep Interview Bot (Simplified)');
  console.log('='.repeat(60));

  try {
    // Initialize bot
    const bot = await initializeBot();

    // Start cleanup job (every hour)
    setInterval(() => {
      console.log('[Cleanup] Running scheduled cleanup...');
      cleanupStaleSessions();
    }, 60 * 60 * 1000);

    console.log('\n[Main] Bot started successfully!');
    console.log('[Main] Active sessions:', sessions.size);
    console.log('[Main] Waiting for messages...\n');
    console.log('='.repeat(60));
    console.log('Configuration:');
    console.log('  - Session Timeout:', CONFIG.sessionTimeoutMinutes, 'minutes');
    console.log('  - Polling Interval:', CONFIG.pollingInterval, 'ms');
    console.log('  - Max Message Length:', CONFIG.maxMessageLength, 'chars');
    console.log('  - Transcript Path:', CONFIG.transcriptBasePath);
    console.log('='.repeat(60));
    console.log('\nPress Ctrl+C to stop the bot\n');

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n\n[Main] Received ${signal}, shutting down...`);
      await bot.stopPolling();
      console.log('[Main] Bot stopped');
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (error) {
    console.error('\n[Main] Failed to start bot:', error);
    process.exit(1);
  }
}

// Start the bot
main();
