/**
 * Storage Layer Export Module
 *
 * This module provides centralized access to all storage components
 * for the Telegram interview bot.
 */

// Export classes
export { SessionStore } from './session-store';
export { FileManager } from './file-manager';

// Export singleton instances (recommended for most use cases)
export { sessionStore } from './session-store';
export { fileManager } from './file-manager';

// Re-export types for convenience
export type { InterviewSession, SessionState, ConversationMessage } from '../types';
