/**
 * Example Usage of Claude Interview Agent Integration
 *
 * This file demonstrates how to use the Claude Agent SDK integration
 * for conducting deep interviews via Telegram.
 */

import { interviewCoordinator } from './coordinator';
import { claudeAgent } from './claude-agent';

/**
 * Example 1: Complete Interview Flow
 */
async function exampleCompleteInterview() {
  console.log('=== Example: Complete Interview Flow ===\n');

  // Initialize the coordinator (this loads the interview guide)
  await interviewCoordinator.initialize();
  console.log('✓ Coordinator initialized\n');

  // Simulate a Telegram user starting an interview
  const chatId = 123456789;
  const userId = 987654321;

  // Step 1: Start registration
  console.log('Step 1: Starting registration...');
  const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);
  console.log(`Bot: ${welcomeMsg}\n`);

  // Step 2: User provides name
  console.log('Step 2: User provides name...');
  const name = 'Елена';
  console.log(`User: ${name}`);
  const professionPrompt = await interviewCoordinator.handleNameResponse(chatId, name);
  console.log(`Bot: ${professionPrompt}\n`);

  // Step 3: User provides profession
  console.log('Step 3: User provides profession...');
  const profession = 'Маркетолог';
  console.log(`User: ${profession}`);
  const introduction = await interviewCoordinator.handleProfessionResponse(chatId, profession);
  console.log(`Bot: ${introduction}\n`);

  // Step 4: Conversation exchange
  console.log('Step 4: Conversation exchange...');
  const userMessage = 'Да, я пользуюсь Яндекс.Еда и Деливери Клаб';
  console.log(`User: ${userMessage}`);
  const response = await interviewCoordinator.processUserMessage(chatId, userMessage);
  console.log(`Bot: ${response}\n`);

  // Step 5: Check status
  console.log('Step 5: Checking interview status...');
  const status = interviewCoordinator.getInterviewStatus(chatId);
  console.log('Status:', JSON.stringify(status, null, 2), '\n');

  // Step 6: Get conversation history
  console.log('Step 6: Getting conversation history...');
  const history = interviewCoordinator.getConversationHistory(chatId);
  console.log(`Total messages in history: ${history.length}\n`);

  // Step 7: End interview (in real scenario, this would happen after many exchanges)
  console.log('Step 7: Ending interview...');
  const farewell = await interviewCoordinator.endInterview(chatId);
  console.log(`Bot: ${farewell}\n`);

  console.log('✓ Interview completed successfully!');
}

/**
 * Example 2: Error Handling
 */
async function exampleErrorHandling() {
  console.log('\n=== Example: Error Handling ===\n');

  const chatId = 999999999;

  try {
    // Try to process message without initialization
    await interviewCoordinator.processUserMessage(chatId, 'Hello');
  } catch (error) {
    console.log('✓ Caught expected error:', error instanceof Error ? error.message : String(error));
  }

  try {
    // Try to get status for non-existent session
    const status = interviewCoordinator.getInterviewStatus(chatId);
    console.log('✓ Status for non-existent session:', status);
  } catch (error) {
    console.log('✓ Handled gracefully:', error instanceof Error ? error.message : String(error));
  }
}

/**
 * Example 3: Session Cleanup
 */
async function exampleSessionCleanup() {
  console.log('\n=== Example: Session Cleanup ===\n');

  // Initialize
  await interviewCoordinator.initialize();

  // Create some sessions
  await interviewCoordinator.startRegistration(111, 111);
  await interviewCoordinator.startRegistration(222, 222);
  await interviewCoordinator.startRegistration(333, 333);

  // Get stats before cleanup
  const statsBefore = interviewCoordinator.getStatistics();
  console.log('Before cleanup:', statsBefore);

  // Run cleanup (with very low threshold to force cleanup)
  const cleanedCount = interviewCoordinator.cleanupStaleSessions(0);
  console.log(`\n✓ Cleaned up ${cleanedCount} sessions`);

  // Get stats after cleanup
  const statsAfter = interviewCoordinator.getStatistics();
  console.log('After cleanup:', statsAfter);
}

/**
 * Example 4: Direct Claude Agent Usage (Advanced)
 */
async function exampleDirectClaudeUsage() {
  console.log('\n=== Example: Direct Claude Agent Usage ===\n');

  // Initialize Claude agent
  await claudeAgent.initialize();
  console.log('✓ Claude agent initialized\n');

  // Start interview directly
  const sessionId = 'test-session-001';
  const response = await claudeAgent.startInterview(sessionId, 'Иван', 'Программист');
  console.log('Claude response:', response, '\n');

  // Process a message
  const userMsg = 'Я часто заказываю еду через приложения';
  console.log(`User: ${userMsg}`);
  const claudeResponse = await claudeAgent.processMessage(sessionId, userMsg);
  console.log(`Claude: ${claudeResponse}\n`);

  // Detect current block
  const currentBlock = claudeAgent.detectCurrentBlock(sessionId);
  console.log(`Current block: ${currentBlock}\n`);

  // Get conversation history
  const history = claudeAgent.getConversationHistory(sessionId);
  console.log(`Conversation history: ${history.length} messages\n`);

  // Get session stats
  const stats = claudeAgent.getSessionStats();
  console.log('Session stats:', stats, '\n');

  // End interview
  const analysis = await claudeAgent.endInterview(sessionId);
  console.log('Analysis:', analysis, '\n');

  console.log('✓ Direct Claude usage completed');
}

/**
 * Example 5: Cancel Interview
 */
async function exampleCancelInterview() {
  console.log('\n=== Example: Cancel Interview ===\n');

  await interviewCoordinator.initialize();

  const chatId = 555555555;
  const userId = 555555555;

  // Start interview
  await interviewCoordinator.startRegistration(chatId, userId);
  await interviewCoordinator.handleNameResponse(chatId, 'Анна');
  await interviewCoordinator.handleProfessionResponse(chatId, 'Дизайнер');

  console.log('Interview started');

  // Process a message
  await interviewCoordinator.processUserMessage(chatId, 'Я пользуюсь Яндекс.Еда');
  console.log('Message processed');

  // Check status
  const statusBefore = interviewCoordinator.getInterviewStatus(chatId);
  console.log('Status before cancel:', statusBefore);

  // Cancel the interview
  const cancelMsg = await interviewCoordinator.cancelInterview(chatId);
  console.log(`\n${cancelMsg}\n`);

  // Check status after cancel
  const statusAfter = interviewCoordinator.getInterviewStatus(chatId);
  console.log('Status after cancel:', statusAfter);

  console.log('\n✓ Interview cancelled successfully');
}

/**
 * Main function to run all examples
 */
async function runExamples() {
  try {
    // Run examples (comment out those you don't want to run)

    // await exampleCompleteInterview();
    // await exampleErrorHandling();
    // await exampleSessionCleanup();
    // await exampleDirectClaudeUsage();
    // await exampleCancelInterview();

    console.log('\n' + '='.repeat(50));
    console.log('All examples completed successfully!');
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\n❌ Error running examples:', error);
    if (error instanceof Error) {
      console.error('Stack trace:', error.stack);
    }
  }
}

// Uncomment to run examples
// runExamples();

/**
 * Export examples for testing
 */
export {
  exampleCompleteInterview,
  exampleErrorHandling,
  exampleSessionCleanup,
  exampleDirectClaudeUsage,
  exampleCancelInterview,
  runExamples,
};
