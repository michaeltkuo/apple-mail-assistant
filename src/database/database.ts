import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { DraftSession, DraftVersion, FeedbackEntry } from '../api/email-draft-controller';

export interface FeedbackAnalytics {
  totalFeedback: number;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  commonModifications: { modification: string; count: number }[];
  averageTokenUsage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class Database {
  private db: sqlite3.Database | null = null;
  private dbPath: string;

  constructor() {
    this.dbPath = process.env.DATABASE_PATH || './data/ai_mail_assistant.db';
  }

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Ensure data directory exists
      const dir = path.dirname(this.dbPath);
      require('fs').mkdirSync(dir, { recursive: true });

      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          reject(err);
          return;
        }

        this.createTables()
          .then(() => resolve())
          .catch(reject);
      });
    });
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const runAsync = promisify(this.db.run.bind(this.db));

    // Draft sessions table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS draft_sessions (
        id TEXT PRIMARY KEY,
        original_email TEXT NOT NULL,
        context TEXT,
        current_draft TEXT NOT NULL,
        current_index INTEGER NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL
      )
    `);

    // Draft versions table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS draft_versions (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        content TEXT NOT NULL,
        modification TEXT NOT NULL,
        prompt_type TEXT NOT NULL,
        custom_prompt TEXT,
        prompt_tokens INTEGER NOT NULL,
        completion_tokens INTEGER NOT NULL,
        total_tokens INTEGER NOT NULL,
        created_at DATETIME NOT NULL,
        FOREIGN KEY (session_id) REFERENCES draft_sessions (id)
      )
    `);

    // Feedback table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS feedback (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        version_id TEXT NOT NULL,
        feedback_type TEXT NOT NULL,
        comments TEXT,
        modification TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        FOREIGN KEY (session_id) REFERENCES draft_sessions (id),
        FOREIGN KEY (version_id) REFERENCES draft_versions (id)
      )
    `);

    // Create indexes for better performance
    await runAsync('CREATE INDEX IF NOT EXISTS idx_draft_sessions_created_at ON draft_sessions(created_at)');
    await runAsync('CREATE INDEX IF NOT EXISTS idx_draft_versions_session_id ON draft_versions(session_id)');
    await runAsync('CREATE INDEX IF NOT EXISTS idx_feedback_session_id ON feedback(session_id)');
    await runAsync('CREATE INDEX IF NOT EXISTS idx_feedback_modification ON feedback(modification)');
  }

  async saveDraftSession(session: DraftSession): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.run(
        `INSERT INTO draft_sessions 
         (id, original_email, context, current_draft, current_index, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          session.id,
          session.originalEmail,
          session.context || null,
          session.currentDraft,
          session.currentIndex,
          session.createdAt.toISOString(),
          session.updatedAt.toISOString()
        ],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async updateDraftSession(session: DraftSession): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.run(
        `UPDATE draft_sessions 
         SET current_draft = ?, current_index = ?, updated_at = ?
         WHERE id = ?`,
        [
          session.currentDraft,
          session.currentIndex,
          session.updatedAt.toISOString(),
          session.id
        ],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async getDraftSession(sessionId: string): Promise<DraftSession | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.get(
        'SELECT * FROM draft_sessions WHERE id = ?',
        [sessionId],
        async (err, row: any) => {
          if (err) {
            reject(err);
            return;
          }

          if (!row) {
            resolve(null);
            return;
          }

          try {
            const versions = await this.getDraftVersions(sessionId);

            resolve({
              id: row.id,
              originalEmail: row.original_email,
              context: row.context,
              currentDraft: row.current_draft,
              currentIndex: row.current_index,
              versions,
              createdAt: new Date(row.created_at),
              updatedAt: new Date(row.updated_at)
            });
          } catch (versionError) {
            reject(versionError);
          }
        }
      );
    });
  }

  async saveDraftVersion(version: DraftVersion): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.run(
        `INSERT INTO draft_versions 
         (id, session_id, content, modification, prompt_type, custom_prompt, 
          prompt_tokens, completion_tokens, total_tokens, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          version.id,
          version.sessionId,
          version.content,
          version.modification,
          version.promptType,
          version.customPrompt || null,
          version.usage.prompt_tokens,
          version.usage.completion_tokens,
          version.usage.total_tokens,
          version.createdAt.toISOString()
        ],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async getDraftVersions(sessionId: string): Promise<DraftVersion[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.all(
        'SELECT * FROM draft_versions WHERE session_id = ? ORDER BY created_at ASC',
        [sessionId],
        (err, rows: any[]) => {
          if (err) {
            reject(err);
            return;
          }

          const versions = rows.map(row => ({
            id: row.id,
            sessionId: row.session_id,
            content: row.content,
            modification: row.modification,
            promptType: row.prompt_type as DraftVersion['promptType'],
            customPrompt: row.custom_prompt,
            usage: {
              prompt_tokens: row.prompt_tokens,
              completion_tokens: row.completion_tokens,
              total_tokens: row.total_tokens
            },
            createdAt: new Date(row.created_at)
          }));

          resolve(versions);
        }
      );
    });
  }

  async saveFeedback(feedback: FeedbackEntry): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db!.run(
        `INSERT INTO feedback 
         (id, session_id, version_id, feedback_type, comments, modification, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          feedback.id,
          feedback.sessionId,
          feedback.versionId,
          feedback.feedbackType,
          feedback.comments || null,
          feedback.modification,
          feedback.createdAt.toISOString()
        ],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async getFeedbackAnalytics(): Promise<FeedbackAnalytics> {
    if (!this.db) throw new Error('Database not initialized');

    const getAsync = promisify(this.db.get.bind(this.db));
    const allAsync = promisify(this.db.all.bind(this.db));

    // Get feedback counts
    const feedbackCounts = await getAsync(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN feedback_type = 'positive' THEN 1 ELSE 0 END) as positive,
        SUM(CASE WHEN feedback_type = 'negative' THEN 1 ELSE 0 END) as negative,
        SUM(CASE WHEN feedback_type = 'neutral' THEN 1 ELSE 0 END) as neutral
      FROM feedback
    `) as any;

    // Get common modifications
    const modifications = await allAsync(`
      SELECT modification, COUNT(*) as count
      FROM feedback
      GROUP BY modification
      ORDER BY count DESC
      LIMIT 10
    `) as any[];

    // Get average token usage
    const tokenUsage = await getAsync(`
      SELECT 
        AVG(prompt_tokens) as avg_prompt_tokens,
        AVG(completion_tokens) as avg_completion_tokens,
        AVG(total_tokens) as avg_total_tokens
      FROM draft_versions
    `) as any;

    return {
      totalFeedback: feedbackCounts?.total || 0,
      positiveCount: feedbackCounts?.positive || 0,
      negativeCount: feedbackCounts?.negative || 0,
      neutralCount: feedbackCounts?.neutral || 0,
      commonModifications: modifications?.map(row => ({
        modification: row.modification,
        count: row.count
      })) || [],
      averageTokenUsage: {
        prompt_tokens: Math.round(tokenUsage?.avg_prompt_tokens || 0),
        completion_tokens: Math.round(tokenUsage?.avg_completion_tokens || 0),
        total_tokens: Math.round(tokenUsage?.avg_total_tokens || 0)
      }
    };
  }

  async close(): Promise<void> {
    if (this.db) {
      return new Promise((resolve, reject) => {
        this.db!.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  }
}
