import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Database } from '../database/database';
import { OpenAIService, DraftRequest } from './openai-service';

export interface DraftSession {
  id: string;
  originalEmail: string;
  context?: string;
  currentDraft: string;
  currentIndex: number;
  versions: DraftVersion[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DraftVersion {
  id: string;
  sessionId: string;
  content: string;
  modification: string;
  promptType: 'initial' | 'shorter' | 'longer' | 'professional' | 'casual' | 'custom';
  customPrompt?: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  createdAt: Date;
}

export interface FeedbackEntry {
  id: string;
  sessionId: string;
  versionId: string;
  feedbackType: 'positive' | 'negative' | 'neutral';
  comments?: string;
  modification: string;
  createdAt: Date;
}

export class EmailDraftController {
  constructor(
    private database: Database,
    private openAIService: OpenAIService
  ) {}

  async createDraft(req: Request, res: Response): Promise<void> {
    try {
      const { originalEmail, context, tone, length }: DraftRequest = req.body;

      if (!originalEmail) {
        res.status(400).json({ error: 'Original email is required' });
        return;
      }

      const sessionId = uuidv4();
      
      const draftResponse = await this.openAIService.generateDraft({
        originalEmail,
        context,
        tone,
        length
      });

      const version: DraftVersion = {
        id: uuidv4(),
        sessionId,
        content: draftResponse.content,
        modification: 'initial draft',
        promptType: 'initial',
        usage: draftResponse.usage,
        createdAt: new Date()
      };

      const session: DraftSession = {
        id: sessionId,
        originalEmail,
        context,
        currentDraft: draftResponse.content,
        currentIndex: 0,
        versions: [version],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await this.database.saveDraftSession(session);
      await this.database.saveDraftVersion(version);

      res.json({
        sessionId,
        draft: draftResponse.content,
        version: 0,
        totalVersions: 1,
        usage: draftResponse.usage
      });
    } catch (error) {
      console.error('Error creating draft:', error);
      res.status(500).json({ error: 'Failed to create draft' });
    }
  }

  async modifyDraft(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.params;
      const { modification, customPrompt } = req.body;

      if (!modification) {
        res.status(400).json({ error: 'Modification type is required' });
        return;
      }

      const session = await this.database.getDraftSession(sessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      let modificationText: string;
      let promptType: DraftVersion['promptType'];

      switch (modification) {
        case 'shorter':
          modificationText = 'make it shorter and more concise';
          promptType = 'shorter';
          break;
        case 'longer':
          modificationText = 'make it longer and more detailed';
          promptType = 'longer';
          break;
        case 'professional':
          modificationText = 'make it more professional in tone';
          promptType = 'professional';
          break;
        case 'casual':
          modificationText = 'make it more casual and friendly';
          promptType = 'casual';
          break;
        case 'custom':
          if (!customPrompt) {
            res.status(400).json({ error: 'Custom prompt is required for custom modification' });
            return;
          }
          modificationText = customPrompt;
          promptType = 'custom';
          break;
        default:
          res.status(400).json({ error: 'Invalid modification type' });
          return;
      }

      const draftResponse = await this.openAIService.modifyDraft(
        session.currentDraft,
        modificationText,
        session.originalEmail
      );

      const version: DraftVersion = {
        id: uuidv4(),
        sessionId,
        content: draftResponse.content,
        modification: modificationText,
        promptType,
        customPrompt: promptType === 'custom' ? customPrompt : undefined,
        usage: draftResponse.usage,
        createdAt: new Date()
      };

      // Add new version to session
      session.versions.push(version);
      session.currentDraft = draftResponse.content;
      session.currentIndex = session.versions.length - 1;
      session.updatedAt = new Date();

      await this.database.updateDraftSession(session);
      await this.database.saveDraftVersion(version);

      res.json({
        sessionId,
        draft: draftResponse.content,
        version: session.currentIndex,
        totalVersions: session.versions.length,
        modification: modificationText,
        usage: draftResponse.usage
      });
    } catch (error) {
      console.error('Error modifying draft:', error);
      res.status(500).json({ error: 'Failed to modify draft' });
    }
  }

  async getSession(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.params;
      
      const session = await this.database.getDraftSession(sessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      res.json({
        sessionId: session.id,
        originalEmail: session.originalEmail,
        context: session.context,
        currentDraft: session.currentDraft,
        currentVersion: session.currentIndex,
        totalVersions: session.versions.length,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      });
    } catch (error) {
      console.error('Error getting session:', error);
      res.status(500).json({ error: 'Failed to get session' });
    }
  }

  async getSessionHistory(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.params;
      
      const versions = await this.database.getDraftVersions(sessionId);
      if (!versions.length) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      res.json({
        sessionId,
        versions: versions.map((version, index) => ({
          index,
          id: version.id,
          content: version.content,
          modification: version.modification,
          promptType: version.promptType,
          customPrompt: version.customPrompt,
          createdAt: version.createdAt
        }))
      });
    } catch (error) {
      console.error('Error getting session history:', error);
      res.status(500).json({ error: 'Failed to get session history' });
    }
  }

  async navigateHistory(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.params;
      const { direction, targetIndex } = req.body;

      const session = await this.database.getDraftSession(sessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      let newIndex = session.currentIndex;

      if (targetIndex !== undefined) {
        if (targetIndex >= 0 && targetIndex < session.versions.length) {
          newIndex = targetIndex;
        } else {
          res.status(400).json({ error: 'Invalid target index' });
          return;
        }
      } else if (direction === 'previous' && session.currentIndex > 0) {
        newIndex = session.currentIndex - 1;
      } else if (direction === 'next' && session.currentIndex < session.versions.length - 1) {
        newIndex = session.currentIndex + 1;
      } else {
        res.status(400).json({ error: 'Cannot navigate in that direction' });
        return;
      }

      session.currentIndex = newIndex;
      session.currentDraft = session.versions[newIndex].content;
      session.updatedAt = new Date();

      await this.database.updateDraftSession(session);

      res.json({
        sessionId,
        draft: session.currentDraft,
        version: newIndex,
        totalVersions: session.versions.length,
        canGoPrevious: newIndex > 0,
        canGoNext: newIndex < session.versions.length - 1
      });
    } catch (error) {
      console.error('Error navigating history:', error);
      res.status(500).json({ error: 'Failed to navigate history' });
    }
  }

  async saveFeedback(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId, versionId, feedbackType, comments, modification } = req.body;

      if (!sessionId || !versionId || !feedbackType || !modification) {
        res.status(400).json({ error: 'Missing required feedback fields' });
        return;
      }

      const feedback: FeedbackEntry = {
        id: uuidv4(),
        sessionId,
        versionId,
        feedbackType,
        comments,
        modification,
        createdAt: new Date()
      };

      await this.database.saveFeedback(feedback);

      res.json({ message: 'Feedback saved successfully', feedbackId: feedback.id });
    } catch (error) {
      console.error('Error saving feedback:', error);
      res.status(500).json({ error: 'Failed to save feedback' });
    }
  }

  async getFeedbackAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const analytics = await this.database.getFeedbackAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error('Error getting feedback analytics:', error);
      res.status(500).json({ error: 'Failed to get feedback analytics' });
    }
  }
}
