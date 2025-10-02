import * as fs from 'fs/promises';
import * as path from 'path';
import { ConversationMessage } from '../types';

/**
 * FileManager handles all file operations for interview transcripts
 *
 * Features:
 * - Creates unique transcript files with timestamps
 * - Appends conversation exchanges in real-time
 * - Adds final analysis and conclusions
 * - Maintains consistent markdown formatting
 * - Handles file system errors gracefully
 */
export class FileManager {
  private baseDir: string;

  constructor(baseDir: string = './agents/deep-interview') {
    this.baseDir = baseDir;
    console.log('[FileManager] Initialized with base directory:', baseDir);
  }

  /**
   * Ensures the base directory exists, creates it if not
   * @private
   */
  private async ensureDirectoryExists(): Promise<void> {
    try {
      await fs.access(this.baseDir);
    } catch (error) {
      console.log('[FileManager] Base directory does not exist, creating:', this.baseDir);
      await fs.mkdir(this.baseDir, { recursive: true });
      console.log('[FileManager] Successfully created directory');
    }
  }

  /**
   * Formats a date for the transcript header
   * @param date - Date to format
   * @returns Formatted date string (YYYY-MM-DD)
   */
  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Formats a time for the transcript header
   * @param date - Date to format
   * @returns Formatted time string (HH:MM)
   */
  private formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  /**
   * Formats a timestamp for filename
   * @param date - Date to format
   * @returns Formatted timestamp (YYYY-MM-DD_HH-MM)
   */
  private formatTimestampForFilename(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}_${hours}-${minutes}`;
  }

  /**
   * Sanitizes a string for use in filename
   * @param str - String to sanitize
   * @returns Sanitized string
   */
  private sanitizeForFilename(str: string): string {
    return str
      .replace(/[\/\\:*?"<>|]/g, '') // Remove invalid filename characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .trim();
  }

  /**
   * Creates a new transcript file with initial header
   * @param name - Respondent's name
   * @param profession - Respondent's profession
   * @returns Path to the created file
   */
  async createTranscriptFile(name: string, profession: string): Promise<string> {
    await this.ensureDirectoryExists();

    const now = new Date();
    const timestamp = this.formatTimestampForFilename(now);
    const sanitizedName = this.sanitizeForFilename(name);
    const sanitizedProfession = this.sanitizeForFilename(profession);

    const filename = `${sanitizedName}_${sanitizedProfession}_${timestamp}.md`;
    const filePath = path.join(this.baseDir, filename);

    const header = `# Глубинное интервью: Исследование сервисов доставки еды

**Респондент**: ${name}
**Профессия**: ${profession}
**Дата**: ${this.formatDate(now)}
**Время начала**: ${this.formatTime(now)}

---

## Вводная часть

`;

    try {
      await fs.writeFile(filePath, header, 'utf-8');

      console.log('[FileManager] Created transcript file', {
        path: filePath,
        name,
        profession,
        timestamp: now.toISOString(),
      });

      return filePath;
    } catch (error) {
      console.error('[FileManager] Failed to create transcript file', {
        path: filePath,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(`Failed to create transcript file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Appends a conversation exchange to the transcript
   * @param filePath - Path to the transcript file
   * @param message - Message to append
   */
  async appendToTranscript(filePath: string, message: ConversationMessage): Promise<void> {
    try {
      // Format the message based on role
      let formattedMessage = '';

      if (message.role === 'assistant') {
        formattedMessage = `**Интервьюер**: ${message.content}\n\n`;
      } else if (message.role === 'user') {
        const userName = message.userName || 'Респондент';
        formattedMessage = `**${userName}**: ${message.content}\n\n`;
      }

      await fs.appendFile(filePath, formattedMessage, 'utf-8');

      console.log('[FileManager] Appended message to transcript', {
        path: filePath,
        role: message.role,
        length: message.content.length,
      });
    } catch (error) {
      console.error('[FileManager] Failed to append to transcript', {
        path: filePath,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(`Failed to append to transcript: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Adds a section header to the transcript (for block transitions)
   * @param filePath - Path to the transcript file
   * @param sectionTitle - Title of the new section
   */
  async addSectionHeader(filePath: string, sectionTitle: string): Promise<void> {
    try {
      const header = `---\n\n## ${sectionTitle}\n\n`;
      await fs.appendFile(filePath, header, 'utf-8');

      console.log('[FileManager] Added section header to transcript', {
        path: filePath,
        section: sectionTitle,
      });
    } catch (error) {
      console.error('[FileManager] Failed to add section header', {
        path: filePath,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(`Failed to add section header: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Adds final analysis and conclusions to the transcript
   * @param filePath - Path to the transcript file
   * @param analysis - Analysis text (optional, will be generated if not provided)
   */
  async addAnalysisToTranscript(filePath: string, analysis?: string): Promise<void> {
    try {
      const now = new Date();
      const endTime = this.formatTime(now);

      let analysisSection = `---\n\n## Анализ и выводы\n\n**Время завершения**: ${endTime}\n\n`;

      if (analysis) {
        analysisSection += `${analysis}\n\n`;
      } else {
        analysisSection += `### Основные паттерны\n\n`;
        analysisSection += `*Анализ будет добавлен после обработки интервью*\n\n`;
      }

      analysisSection += `---\n\n*Интервью завершено. Благодарим за участие!*\n`;

      await fs.appendFile(filePath, analysisSection, 'utf-8');

      console.log('[FileManager] Added analysis section to transcript', {
        path: filePath,
        hasCustomAnalysis: !!analysis,
        endTime,
      });
    } catch (error) {
      console.error('[FileManager] Failed to add analysis to transcript', {
        path: filePath,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(`Failed to add analysis: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Reads the entire transcript file
   * @param filePath - Path to the transcript file
   * @returns The transcript content
   */
  async readTranscript(filePath: string): Promise<string> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');

      console.log('[FileManager] Read transcript file', {
        path: filePath,
        size: content.length,
      });

      return content;
    } catch (error) {
      console.error('[FileManager] Failed to read transcript', {
        path: filePath,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(`Failed to read transcript: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Checks if a transcript file exists
   * @param filePath - Path to check
   * @returns True if file exists, false otherwise
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets the base directory path
   * @returns The base directory path
   */
  getBaseDir(): string {
    return this.baseDir;
  }
}

// Export singleton instance for convenience
export const fileManager = new FileManager();
