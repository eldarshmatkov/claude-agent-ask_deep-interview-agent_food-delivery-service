import { InterviewSession, SessionState } from '../types';

/**
 * SessionStore manages active interview sessions in memory
 *
 * Features:
 * - Map-based storage for fast lookups by chatId
 * - Automatic cleanup of stale sessions
 * - Type-safe session management
 * - Logging for session lifecycle events
 */
export class SessionStore {
  private sessions: Map<number, InterviewSession>;

  constructor() {
    this.sessions = new Map();
    console.log('[SessionStore] Initialized with empty session storage');
  }

  /**
   * Creates a new interview session
   * @param chatId - Telegram chat ID
   * @param userId - Telegram user ID
   * @returns The created session
   */
  create(chatId: number, userId: number): InterviewSession {
    const session: InterviewSession = {
      chatId,
      userId,
      userName: '',
      profession: '',
      startTime: new Date(),
      currentBlock: 'intro',
      transcriptPath: '',
      messageHistory: [],
      state: 'idle',
    };

    this.sessions.set(chatId, session);

    console.log('[SessionStore] Created new session', {
      chatId,
      userId,
      timestamp: session.startTime.toISOString(),
    });

    return session;
  }

  /**
   * Retrieves a session by chat ID
   * @param chatId - Telegram chat ID
   * @returns The session if found, undefined otherwise
   */
  get(chatId: number): InterviewSession | undefined {
    return this.sessions.get(chatId);
  }

  /**
   * Updates an existing session with partial data
   * @param chatId - Telegram chat ID
   * @param updates - Partial session data to update
   */
  update(chatId: number, updates: Partial<InterviewSession>): void {
    const session = this.sessions.get(chatId);

    if (!session) {
      console.error('[SessionStore] Cannot update: session not found', { chatId });
      throw new Error(`Session not found for chatId: ${chatId}`);
    }

    const updatedSession = { ...session, ...updates };
    this.sessions.set(chatId, updatedSession);

    console.log('[SessionStore] Updated session', {
      chatId,
      updates: Object.keys(updates),
    });
  }

  /**
   * Removes a session
   * @param chatId - Telegram chat ID
   */
  remove(chatId: number): void {
    const existed = this.sessions.delete(chatId);

    if (existed) {
      console.log('[SessionStore] Removed session', { chatId });
    } else {
      console.warn('[SessionStore] Attempted to remove non-existent session', { chatId });
    }
  }

  /**
   * Sets the session state
   * @param chatId - Telegram chat ID
   * @param state - New session state
   */
  setState(chatId: number, state: SessionState): void {
    this.update(chatId, { state });
  }

  /**
   * Sets the user name
   * @param chatId - Telegram chat ID
   * @param userName - User's name
   */
  setName(chatId: number, userName: string): void {
    this.update(chatId, { userName });
  }

  /**
   * Sets the user profession
   * @param chatId - Telegram chat ID
   * @param profession - User's profession
   */
  setProfession(chatId: number, profession: string): void {
    this.update(chatId, { profession });
  }

  /**
   * Sets the transcript file path
   * @param chatId - Telegram chat ID
   * @param transcriptPath - Path to transcript file
   */
  setTranscriptPath(chatId: number, transcriptPath: string): void {
    this.update(chatId, { transcriptPath });
  }

  /**
   * Gets all active sessions
   * @returns Map of all sessions
   */
  getAll(): Map<number, InterviewSession> {
    return new Map(this.sessions);
  }

  /**
   * Cleans up stale sessions that exceed the maximum age
   * @param maxAgeMinutes - Maximum age in minutes for a session to be considered valid
   * @returns Number of sessions cleaned up
   */
  cleanup(maxAgeMinutes: number): number {
    const now = new Date();
    let cleanedCount = 0;

    for (const [chatId, session] of this.sessions.entries()) {
      const ageMinutes = (now.getTime() - session.startTime.getTime()) / (1000 * 60);

      if (ageMinutes > maxAgeMinutes) {
        this.sessions.delete(chatId);
        cleanedCount++;

        console.log('[SessionStore] Cleaned up stale session', {
          chatId,
          ageMinutes: Math.round(ageMinutes),
          userName: session.userName,
          state: session.state,
        });
      }
    }

    if (cleanedCount > 0) {
      console.log('[SessionStore] Cleanup completed', {
        removedSessions: cleanedCount,
        remainingSessions: this.sessions.size,
      });
    }

    return cleanedCount;
  }

  /**
   * Gets the total number of active sessions
   * @returns Number of active sessions
   */
  getActiveCount(): number {
    return this.sessions.size;
  }

  /**
   * Checks if a session exists
   * @param chatId - Telegram chat ID
   * @returns True if session exists, false otherwise
   */
  has(chatId: number): boolean {
    return this.sessions.has(chatId);
  }
}

// Export singleton instance for convenience
export const sessionStore = new SessionStore();
