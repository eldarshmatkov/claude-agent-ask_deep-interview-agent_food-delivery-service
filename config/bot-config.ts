import * as dotenv from 'dotenv';
import { BotConfig } from '../src/types';

dotenv.config();

export const config: BotConfig = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  transcriptBasePath: process.env.TRANSCRIPT_BASE_PATH || './agents/deep-interview',
  sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES || '60', 10),
  pollingInterval: parseInt(process.env.BOT_POLLING_INTERVAL || '1000', 10),
  maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '4096', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
};

export function validateConfig(): void {
  const errors: string[] = [];

  if (!config.telegramBotToken) {
    errors.push('TELEGRAM_BOT_TOKEN is required');
  }

  if (!config.anthropicApiKey) {
    errors.push('ANTHROPIC_API_KEY is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

export const INTERVIEW_BLOCKS = [
  {
    name: 'intro',
    title: 'Введение',
    estimatedDuration: '8-10 минут',
    questions: [
      'Как вас зовут?',
      'Кем вы работаете?',
      'Расскажите немного о себе',
    ],
  },
  {
    name: 'block1',
    title: 'Опыт использования сервисов',
    estimatedDuration: '7-8 минут',
    questions: [
      'Какими сервисами доставки еды вы пользуетесь?',
      'Как часто заказываете доставку?',
      'В каких ситуациях обычно заказываете?',
    ],
  },
  {
    name: 'block2',
    title: 'Потребности и мотивация',
    estimatedDuration: '7-8 минут',
    questions: [
      'Что для вас важно при выборе сервиса доставки?',
      'Расскажите о последнем заказе',
      'Что вас мотивирует использовать доставку?',
    ],
  },
  {
    name: 'block3',
    title: 'Что работает хорошо',
    estimatedDuration: '5-7 минут',
    questions: [
      'Что вам больше всего нравится в используемых сервисах?',
      'Какие функции особенно ценные?',
      'Есть ли моменты, которые вас восхищают?',
    ],
  },
  {
    name: 'block4',
    title: 'Проблемы и боли',
    estimatedDuration: '5-7 минут',
    questions: [
      'С какими проблемами сталкивались?',
      'Что вас раздражает или разочаровывает?',
      'Чего не хватает в текущих сервисах?',
    ],
  },
  {
    name: 'conclusion',
    title: 'Завершение',
    estimatedDuration: '5-7 минут',
    questions: [
      'Если бы вы создавали идеальный сервис доставки, что бы в нём было?',
      'Хотите что-то добавить?',
    ],
  },
];

export const BOT_COMMANDS = [
  { command: 'start', description: 'Начать новое интервью' },
  { command: 'interview', description: 'Начать новое интервью (alias для /start)' },
  { command: 'stop', description: 'Завершить текущее интервью' },
  { command: 'status', description: 'Показать статус текущего интервью' },
  { command: 'help', description: 'Показать список команд' },
];
