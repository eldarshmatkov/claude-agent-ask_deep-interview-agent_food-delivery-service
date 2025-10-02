/**
 * Interview Module - Claude Agent SDK Integration
 *
 * This module provides a complete integration with the Claude Agent SDK
 * for conducting professional deep interviews via Telegram.
 *
 * Main Components:
 * - ClaudeInterviewAgent: Handles all Claude API interactions
 * - InterviewCoordinator: Orchestrates the interview flow
 *
 * Usage:
 * ```typescript
 * import { interviewCoordinator } from './interview';
 *
 * // Initialize
 * await interviewCoordinator.initialize();
 *
 * // Start registration
 * const welcomeMsg = await interviewCoordinator.startRegistration(chatId, userId);
 *
 * // Handle responses
 * const professionPrompt = await interviewCoordinator.handleNameResponse(chatId, name);
 * const introduction = await interviewCoordinator.handleProfessionResponse(chatId, profession);
 *
 * // Process messages
 * const response = await interviewCoordinator.processUserMessage(chatId, userMessage);
 *
 * // End interview
 * const farewell = await interviewCoordinator.endInterview(chatId);
 * ```
 */

export { ClaudeInterviewAgent, claudeAgent, createClaudeAgent } from './claude-agent';
export { InterviewCoordinator, interviewCoordinator } from './coordinator';
