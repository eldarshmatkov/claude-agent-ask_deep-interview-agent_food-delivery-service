export interface InterviewSession {
  chatId: number;
  userId: number;
  userName: string;
  profession: string;
  startTime: Date;
  currentBlock: 'intro' | 'block1' | 'block2' | 'block3' | 'block4' | 'conclusion';
  transcriptPath: string;
  messageHistory: ConversationMessage[];
  state: SessionState;
}

export type SessionState =
  | 'idle'
  | 'awaiting_name'
  | 'awaiting_profession'
  | 'active_interview'
  | 'completed';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  userName?: string;
}

export interface BotConfig {
  telegramBotToken: string;
  anthropicApiKey: string;
  transcriptBasePath: string;
  sessionTimeoutMinutes: number;
  pollingInterval: number;
  maxMessageLength: number;
  logLevel: string;
}

export interface TranscriptMetadata {
  userName: string;
  profession: string;
  startTime: Date;
  endTime?: Date;
  totalDuration?: string;
  messageCount: number;
}

export interface InterviewBlock {
  name: string;
  title: string;
  estimatedDuration: string;
  questions: string[];
}

export interface BotCommand {
  command: string;
  description: string;
  handler: (chatId: number, userId: number, args?: string[]) => Promise<void>;
}

export interface StorageService {
  createTranscript(metadata: TranscriptMetadata): Promise<string>;
  appendMessage(transcriptPath: string, message: ConversationMessage): Promise<void>;
  finalizeTranscript(transcriptPath: string, analysis?: string): Promise<void>;
  getTranscript(transcriptPath: string): Promise<string>;
}

export interface SessionStore {
  create(chatId: number, userId: number): InterviewSession;
  get(chatId: number): InterviewSession | undefined;
  update(chatId: number, updates: Partial<InterviewSession>): void;
  remove(chatId: number): void;
  getAll(): Map<number, InterviewSession>;
  cleanup(maxAgeMinutes: number): number;
}
