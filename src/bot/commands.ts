import TelegramBot from 'node-telegram-bot-api';
import { interviewCoordinator } from '../interview';
import { config } from '../config';

/**
 * Bot Commands Implementation
 *
 * Implements all bot commands defined in config.botCommands:
 * - /start - Initialize and start registration
 * - /interview - Alias for /start
 * - /stop - Gracefully end current interview
 * - /status - Show interview progress
 * - /help - Display available commands and usage
 */

/**
 * Handle /start command
 * Initialize conversation and ask for user's name
 */
export async function handleStartCommand(
  bot: TelegramBot,
  chatId: number,
  userId: number
): Promise<void> {
  console.log('[Commands] /start command received', { chatId, userId });

  try {
    // Send typing indicator
    await bot.sendChatAction(chatId, 'typing');

    // Start registration process
    const welcomeMessage = await interviewCoordinator.startRegistration(chatId, userId);

    await bot.sendMessage(chatId, welcomeMessage, {
      parse_mode: 'Markdown',
    });

    console.log('[Commands] /start command completed', { chatId });
  } catch (error) {
    console.error('[Commands] /start command failed', {
      chatId,
      error: error instanceof Error ? error.message : String(error),
    });

    await bot.sendMessage(
      chatId,
      'Извините, произошла ошибка при запуске интервью. Пожалуйста, попробуйте снова.'
    );
  }
}

/**
 * Handle /interview command
 * Alias for /start command
 */
export async function handleInterviewCommand(
  bot: TelegramBot,
  chatId: number,
  userId: number
): Promise<void> {
  console.log('[Commands] /interview command received (redirecting to /start)', {
    chatId,
    userId,
  });

  // Just redirect to /start
  await handleStartCommand(bot, chatId, userId);
}

/**
 * Handle /stop command
 * Gracefully end current interview
 */
export async function handleStopCommand(
  bot: TelegramBot,
  chatId: number
): Promise<void> {
  console.log('[Commands] /stop command received', { chatId });

  try {
    // Send typing indicator
    await bot.sendChatAction(chatId, 'typing');

    // End the interview
    const farewellMessage = await interviewCoordinator.endInterview(chatId);

    await bot.sendMessage(chatId, farewellMessage, {
      parse_mode: 'Markdown',
    });

    console.log('[Commands] /stop command completed', { chatId });
  } catch (error) {
    console.error('[Commands] /stop command failed', {
      chatId,
      error: error instanceof Error ? error.message : String(error),
    });

    // If there's no session, inform the user
    if (error instanceof Error && error.message.includes('Session not found')) {
      await bot.sendMessage(chatId, 'У вас нет активного интервью для завершения.');
    } else {
      await bot.sendMessage(
        chatId,
        'Извините, произошла ошибка при завершении интервью. Попробуйте снова.'
      );
    }
  }
}

/**
 * Handle /status command
 * Show current interview progress
 */
export async function handleStatusCommand(
  bot: TelegramBot,
  chatId: number
): Promise<void> {
  console.log('[Commands] /status command received', { chatId });

  try {
    // Send typing indicator
    await bot.sendChatAction(chatId, 'typing');

    // Get interview status
    const status = interviewCoordinator.getInterviewStatus(chatId);

    // Format status message
    let statusMessage: string;

    if (!status.active && status.state === 'no_session') {
      statusMessage = `📊 *Статус интервью*

У вас нет активного интервью.

Используйте /start чтобы начать новое интервью.`;
    } else if (status.state === 'awaiting_name') {
      statusMessage = `📊 *Статус интервью*

Состояние: Ожидание имени
Этап: Регистрация`;
    } else if (status.state === 'awaiting_profession') {
      statusMessage = `📊 *Статус интервью*

Состояние: Ожидание профессии
Этап: Регистрация`;
    } else if (status.state === 'active_interview') {
      const blockTitles: Record<string, string> = {
        intro: 'Вводная часть',
        block1: 'Блок 1: Опыт использования сервисов',
        block2: 'Блок 2: Потребности и мотивация',
        block3: 'Блок 3: Что работает хорошо',
        block4: 'Блок 4: Проблемы и боли',
        conclusion: 'Завершение',
      };

      const blockTitle = status.currentBlock
        ? blockTitles[status.currentBlock] || status.currentBlock
        : 'Неизвестный блок';

      statusMessage = `📊 *Статус интервью*

Состояние: Активное интервью
Текущий блок: ${blockTitle}
Количество сообщений: ${status.messageCount || 0}
Длительность: ${status.duration || '0м'}

Используйте /stop для завершения интервью.`;
    } else if (status.state === 'completed') {
      statusMessage = `📊 *Статус интервью*

Состояние: Завершено
Количество сообщений: ${status.messageCount || 0}
Длительность: ${status.duration || '0м'}

Интервью успешно завершено и сохранено.
Используйте /start для начала нового интервью.`;
    } else {
      statusMessage = `📊 *Статус интервью*

Состояние: ${status.state}

Используйте /help для получения помощи.`;
    }

    await bot.sendMessage(chatId, statusMessage, {
      parse_mode: 'Markdown',
    });

    console.log('[Commands] /status command completed', { chatId, status });
  } catch (error) {
    console.error('[Commands] /status command failed', {
      chatId,
      error: error instanceof Error ? error.message : String(error),
    });

    await bot.sendMessage(
      chatId,
      'Извините, произошла ошибка при получении статуса. Попробуйте снова.'
    );
  }
}

/**
 * Handle /help command
 * Display available commands and usage instructions
 */
export async function handleHelpCommand(
  bot: TelegramBot,
  chatId: number
): Promise<void> {
  console.log('[Commands] /help command received', { chatId });

  try {
    // Send typing indicator
    await bot.sendChatAction(chatId, 'typing');

    const helpMessage = `🤖 *Бот для проведения глубинных интервью*

Этот бот проводит профессиональные глубинные интервью о сервисах доставки еды. Интервью следует структурированному плану и адаптируется к вашим ответам.

*Доступные команды:*

/start - Начать новое интервью
/interview - Начать новое интервью (алиас)
/status - Показать статус текущего интервью
/stop - Завершить текущее интервью
/help - Показать это сообщение

*Как это работает:*

1. Используйте /start для начала интервью
2. Введите ваше имя и профессию
3. Отвечайте на вопросы интервьюера
4. Интервью длится примерно 40-45 минут
5. После завершения ваши ответы будут сохранены

*Структура интервью:*

• Вводная часть (8-10 мин)
• Блок 1: Опыт использования сервисов
• Блок 2: Потребности и мотивация
• Блок 3: Что работает хорошо
• Блок 4: Проблемы и боли
• Завершение (5-7 мин)

*Советы:*

✓ Отвечайте развернуто и честно
✓ Делитесь конкретными примерами
✓ Не торопитесь с ответами
✓ Можете завершить интервью в любой момент с помощью /stop

Готовы начать? Используйте /start`;

    await bot.sendMessage(chatId, helpMessage, {
      parse_mode: 'Markdown',
    });

    console.log('[Commands] /help command completed', { chatId });
  } catch (error) {
    console.error('[Commands] /help command failed', {
      chatId,
      error: error instanceof Error ? error.message : String(error),
    });

    await bot.sendMessage(
      chatId,
      'Извините, произошла ошибка при отображении помощи.'
    );
  }
}

/**
 * Handle unknown commands
 */
export async function handleUnknownCommand(
  bot: TelegramBot,
  chatId: number,
  command: string
): Promise<void> {
  console.log('[Commands] Unknown command received', { chatId, command });

  const message = `Неизвестная команда: ${command}

Используйте /help для просмотра доступных команд.`;

  await bot.sendMessage(chatId, message);
}

/**
 * Set up bot commands menu in Telegram
 * This displays the commands in the bot's menu
 */
export async function setupBotCommands(bot: TelegramBot): Promise<void> {
  try {
    const commands = config.telegramCommandList;

    await bot.setMyCommands(commands);

    console.log('[Commands] Bot commands menu set up successfully', {
      commandCount: commands.length,
    });
  } catch (error) {
    console.error('[Commands] Failed to set up bot commands menu', {
      error: error instanceof Error ? error.message : String(error),
    });
    // Don't throw - this is not critical
  }
}
