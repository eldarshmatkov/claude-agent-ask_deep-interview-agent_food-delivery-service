/**
 * Example usage of SessionStore and FileManager
 * This file demonstrates how to use the storage layer components
 */

import { sessionStore } from './session-store';
import { fileManager } from './file-manager';

/**
 * Example: Complete interview flow
 */
async function exampleInterviewFlow() {
  const chatId = 123456789;
  const userId = 987654321;

  console.log('\n=== Starting Interview Flow Example ===\n');

  // Step 1: Create a new session
  console.log('Step 1: Creating session...');
  const session = sessionStore.create(chatId, userId);
  console.log('Session created:', {
    chatId: session.chatId,
    state: session.state,
  });

  // Step 2: User provides name
  console.log('\nStep 2: Setting user name...');
  sessionStore.setName(chatId, 'Елена');
  sessionStore.setState(chatId, 'awaiting_profession');

  // Step 3: User provides profession
  console.log('\nStep 3: Setting profession...');
  sessionStore.setProfession(chatId, 'Маркетолог');

  // Step 4: Create transcript file
  console.log('\nStep 4: Creating transcript file...');
  const updatedSession = sessionStore.get(chatId);
  const transcriptPath = await fileManager.createTranscriptFile(
    updatedSession!.userName,
    updatedSession!.profession
  );
  console.log('Transcript file created at:', transcriptPath);

  // Step 5: Save transcript path to session
  sessionStore.setTranscriptPath(chatId, transcriptPath);
  sessionStore.setState(chatId, 'active_interview');
  sessionStore.update(chatId, { currentBlock: 'intro' });

  // Step 6: Simulate conversation exchanges
  console.log('\nStep 5: Simulating conversation...');

  // First exchange - Introduction
  await fileManager.appendToTranscript(transcriptPath, {
    role: 'assistant',
    content:
      'Здравствуйте! Сегодня я хотел бы узнать о вашем опыте использования сервисов доставки еды. Расскажите немного о себе.',
    timestamp: new Date(),
  });

  await fileManager.appendToTranscript(transcriptPath, {
    role: 'user',
    content:
      'Здравствуйте! Я Елена, работаю маркетологом в IT-компании. Живу в Москве, часто заказываю еду на дом.',
    timestamp: new Date(),
    userName: 'Елена',
  });

  // Transition to Block 1
  await fileManager.addSectionHeader(transcriptPath, 'Блок 1: Опыт использования сервисов');
  sessionStore.update(chatId, { currentBlock: 'block1' });

  await fileManager.appendToTranscript(transcriptPath, {
    role: 'assistant',
    content: 'Какими сервисами доставки еды вы пользуетесь?',
    timestamp: new Date(),
  });

  await fileManager.appendToTranscript(transcriptPath, {
    role: 'user',
    content: 'В основном Яндекс.Еда и Delivery Club. Раньше использовала еще один, но перестала.',
    timestamp: new Date(),
    userName: 'Елена',
  });

  // Another exchange
  await fileManager.appendToTranscript(transcriptPath, {
    role: 'assistant',
    content: 'Как часто вы заказываете доставку?',
    timestamp: new Date(),
  });

  await fileManager.appendToTranscript(transcriptPath, {
    role: 'user',
    content: 'Примерно 2-3 раза в неделю, особенно в рабочие дни когда не успеваю готовить.',
    timestamp: new Date(),
    userName: 'Елена',
  });

  // Step 7: Complete interview
  console.log('\nStep 6: Completing interview...');

  // Add final analysis
  const analysis = `### Основные паттерны
- Активный пользователь сервисов доставки (2-3 раза в неделю)
- Использует два основных сервиса: Яндекс.Еда и Delivery Club
- Заказывает преимущественно в рабочие дни

### Главные мотивации
- Экономия времени (не успевает готовить)
- Удобство использования

### Факторы удовлетворенности
- Быстрота доставки
- Широкий выбор ресторанов

### Основные боли
- *Будут выявлены в следующих блоках интервью*`;

  await fileManager.addAnalysisToTranscript(transcriptPath, analysis);

  // Update session state
  sessionStore.setState(chatId, 'completed');

  console.log('\nStep 7: Reading transcript...');
  const transcriptContent = await fileManager.readTranscript(transcriptPath);
  console.log('Transcript length:', transcriptContent.length, 'characters');

  // Step 8: Clean up session
  console.log('\nStep 8: Removing session...');
  sessionStore.remove(chatId);

  console.log('\n=== Interview Flow Example Completed ===\n');
  console.log('Transcript saved to:', transcriptPath);
}

/**
 * Example: Multiple concurrent sessions
 */
async function exampleConcurrentSessions() {
  console.log('\n=== Multiple Concurrent Sessions Example ===\n');

  // Create multiple sessions
  const users = [
    { chatId: 111, userId: 1, name: 'Иван', profession: 'Программист' },
    { chatId: 222, userId: 2, name: 'Мария', profession: 'Дизайнер' },
    { chatId: 333, userId: 3, name: 'Петр', profession: 'Менеджер' },
  ];

  console.log('Creating sessions for', users.length, 'users...');

  for (const user of users) {
    sessionStore.create(user.chatId, user.userId);
    sessionStore.setName(user.chatId, user.name);
    sessionStore.setProfession(user.chatId, user.profession);
    sessionStore.setState(user.chatId, 'active_interview');

    const transcriptPath = await fileManager.createTranscriptFile(user.name, user.profession);
    sessionStore.setTranscriptPath(user.chatId, transcriptPath);

    console.log(`  - ${user.name} (${user.profession}): ${transcriptPath}`);
  }

  console.log('\nActive sessions:', sessionStore.getActiveCount());

  // Check specific session
  const mariaSession = sessionStore.get(222);
  console.log('\nМария session:', {
    name: mariaSession?.userName,
    profession: mariaSession?.profession,
    state: mariaSession?.state,
  });

  // Clean up
  console.log('\nCleaning up sessions...');
  users.forEach((user) => sessionStore.remove(user.chatId));
  console.log('Remaining sessions:', sessionStore.getActiveCount());

  console.log('\n=== Concurrent Sessions Example Completed ===\n');
}

/**
 * Example: Session cleanup
 */
async function exampleSessionCleanup() {
  console.log('\n=== Session Cleanup Example ===\n');

  // Create sessions with different ages
  console.log('Creating sessions...');

  // Recent session
  const recentChatId = 1001;
  sessionStore.create(recentChatId, 1);
  sessionStore.setName(recentChatId, 'Свежая');

  // Old session (manually adjust timestamp)
  const oldChatId = 1002;
  const oldSession = sessionStore.create(oldChatId, 2);
  sessionStore.setName(oldChatId, 'Старая');

  // Manually set old timestamp (2 hours ago)
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  sessionStore.update(oldChatId, { startTime: twoHoursAgo });

  console.log('Created 2 sessions:');
  console.log('  - Recent session (just now)');
  console.log('  - Old session (2 hours ago)');
  console.log('Active sessions:', sessionStore.getActiveCount());

  // Clean up sessions older than 1 hour
  console.log('\nRunning cleanup (sessions older than 60 minutes)...');
  const removed = sessionStore.cleanup(60);
  console.log('Removed sessions:', removed);
  console.log('Remaining sessions:', sessionStore.getActiveCount());

  // Verify recent session still exists
  const recentSession = sessionStore.get(recentChatId);
  console.log('\nRecent session still exists:', !!recentSession);

  // Clean up
  sessionStore.remove(recentChatId);

  console.log('\n=== Session Cleanup Example Completed ===\n');
}

/**
 * Run all examples
 */
async function runExamples() {
  try {
    await exampleInterviewFlow();
    await exampleConcurrentSessions();
    await exampleSessionCleanup();
  } catch (error) {
    console.error('Error running examples:', error);
  }
}

// Uncomment to run examples:
// runExamples();

export { exampleInterviewFlow, exampleConcurrentSessions, exampleSessionCleanup };
