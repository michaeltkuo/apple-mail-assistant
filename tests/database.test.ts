import { Database } from '../src/database/database';
import { DraftSession, DraftVersion, FeedbackEntry } from '../src/api/email-draft-controller';
import path from 'path';
import fs from 'fs';

describe('Database', () => {
  let database: Database;
  const testDbPath = './test-data/test.db';

  beforeEach(async () => {
    // Ensure test directory exists
    const dir = path.dirname(testDbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Remove existing test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }

    // Set test database path
    process.env.DATABASE_PATH = testDbPath;
    database = new Database();
    await database.initialize();
  });

  afterEach(async () => {
    await database.close();
    
    // Clean up test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('Draft Sessions', () => {
    it('should save and retrieve a draft session', async () => {
      const session: DraftSession = {
        id: 'test-session-1',
        originalEmail: 'Test original email content',
        context: 'Test context',
        currentDraft: 'Test current draft',
        currentIndex: 0,
        versions: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await database.saveDraftSession(session);
      const retrieved = await database.getDraftSession(session.id);

      expect(retrieved).toBeDefined();
      expect(retrieved!.id).toBe(session.id);
      expect(retrieved!.originalEmail).toBe(session.originalEmail);
      expect(retrieved!.context).toBe(session.context);
      expect(retrieved!.currentDraft).toBe(session.currentDraft);
    });

    it('should update a draft session', async () => {
      const session: DraftSession = {
        id: 'test-session-2',
        originalEmail: 'Test original email',
        currentDraft: 'Initial draft',
        currentIndex: 0,
        versions: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await database.saveDraftSession(session);

      // Update the session
      session.currentDraft = 'Updated draft';
      session.currentIndex = 1;
      session.updatedAt = new Date();

      await database.updateDraftSession(session);
      const retrieved = await database.getDraftSession(session.id);

      expect(retrieved!.currentDraft).toBe('Updated draft');
      expect(retrieved!.currentIndex).toBe(1);
    });

    it('should return null for non-existent session', async () => {
      const retrieved = await database.getDraftSession('non-existent');
      expect(retrieved).toBeNull();
    });
  });

  describe('Draft Versions', () => {
    beforeEach(async () => {
      // Create a session first
      const session: DraftSession = {
        id: 'test-session-3',
        originalEmail: 'Test email',
        currentDraft: 'Test draft',
        currentIndex: 0,
        versions: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      await database.saveDraftSession(session);
    });

    it('should save and retrieve draft versions', async () => {
      const version: DraftVersion = {
        id: 'version-1',
        sessionId: 'test-session-3',
        content: 'Draft version content',
        modification: 'initial draft',
        promptType: 'initial',
        usage: {
          prompt_tokens: 50,
          completion_tokens: 100,
          total_tokens: 150
        },
        createdAt: new Date()
      };

      await database.saveDraftVersion(version);
      const versions = await database.getDraftVersions('test-session-3');

      expect(versions).toHaveLength(1);
      expect(versions[0].id).toBe(version.id);
      expect(versions[0].content).toBe(version.content);
      expect(versions[0].usage.total_tokens).toBe(150);
    });

    it('should retrieve versions in chronological order', async () => {
      const versions: DraftVersion[] = [
        {
          id: 'version-1',
          sessionId: 'test-session-3',
          content: 'First version',
          modification: 'initial',
          promptType: 'initial',
          usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
          createdAt: new Date('2023-01-01')
        },
        {
          id: 'version-2',
          sessionId: 'test-session-3',
          content: 'Second version',
          modification: 'make shorter',
          promptType: 'shorter',
          usage: { prompt_tokens: 15, completion_tokens: 25, total_tokens: 40 },
          createdAt: new Date('2023-01-02')
        }
      ];

      for (const version of versions) {
        await database.saveDraftVersion(version);
      }

      const retrieved = await database.getDraftVersions('test-session-3');
      expect(retrieved).toHaveLength(2);
      expect(retrieved[0].id).toBe('version-1');
      expect(retrieved[1].id).toBe('version-2');
    });
  });

  describe('Feedback', () => {
    beforeEach(async () => {
      // Create session and version
      const session: DraftSession = {
        id: 'test-session-4',
        originalEmail: 'Test email',
        currentDraft: 'Test draft',
        currentIndex: 0,
        versions: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      await database.saveDraftSession(session);

      const version: DraftVersion = {
        id: 'version-1',
        sessionId: 'test-session-4',
        content: 'Test content',
        modification: 'test modification',
        promptType: 'initial',
        usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
        createdAt: new Date()
      };
      await database.saveDraftVersion(version);
    });

    it('should save feedback', async () => {
      const feedback: FeedbackEntry = {
        id: 'feedback-1',
        sessionId: 'test-session-4',
        versionId: 'version-1',
        feedbackType: 'positive',
        comments: 'Great response!',
        modification: 'make shorter',
        createdAt: new Date()
      };

      await database.saveFeedback(feedback);

      // Verify by checking analytics
      const analytics = await database.getFeedbackAnalytics();
      expect(analytics.totalFeedback).toBe(1);
      expect(analytics.positiveCount).toBe(1);
    });

    it('should generate feedback analytics', async () => {
      const feedbacks: FeedbackEntry[] = [
        {
          id: 'feedback-1',
          sessionId: 'test-session-4',
          versionId: 'version-1',
          feedbackType: 'positive',
          modification: 'make shorter',
          createdAt: new Date()
        },
        {
          id: 'feedback-2',
          sessionId: 'test-session-4',
          versionId: 'version-1',
          feedbackType: 'negative',
          modification: 'make longer',
          createdAt: new Date()
        },
        {
          id: 'feedback-3',
          sessionId: 'test-session-4',
          versionId: 'version-1',
          feedbackType: 'positive',
          modification: 'make shorter',
          createdAt: new Date()
        }
      ];

      for (const feedback of feedbacks) {
        await database.saveFeedback(feedback);
      }

      const analytics = await database.getFeedbackAnalytics();

      expect(analytics.totalFeedback).toBe(3);
      expect(analytics.positiveCount).toBe(2);
      expect(analytics.negativeCount).toBe(1);
      expect(analytics.neutralCount).toBe(0);
      expect(analytics.commonModifications).toContainEqual({
        modification: 'make shorter',
        count: 2
      });
    });
  });
});
