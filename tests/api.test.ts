import request from 'supertest';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables for testing
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import app from '../src/api/server';

describe('API Endpoints', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body.timestamp).toBeDefined();
    });
  });

  describe('Draft Email', () => {
    it('should create a new draft', async () => {
      const originalEmail = 'Hi John, I hope you are doing well. Can we schedule a meeting next week? Best regards, Jane';
      
      const response = await request(app)
        .post('/api/draft')
        .send({
          originalEmail,
          context: 'Meeting about project planning'
        })
        .expect(200);

      expect(response.body.sessionId).toBeDefined();
      expect(response.body.draft).toBeDefined();
      expect(response.body.version).toBe(0);
      expect(response.body.totalVersions).toBe(1);
      expect(response.body.usage).toBeDefined();
    });

    it('should require original email', async () => {
      const response = await request(app)
        .post('/api/draft')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Original email is required');
    });

    it('should handle different tones and lengths', async () => {
      const originalEmail = 'Thanks for your email. I will get back to you soon.';
      
      const response = await request(app)
        .post('/api/draft')
        .send({
          originalEmail,
          tone: 'professional',
          length: 'short'
        })
        .expect(200);

      expect(response.body.draft).toBeDefined();
    });
  });

  describe('Modify Draft', () => {
    let sessionId: string;

    beforeEach(async () => {
      // Create a draft first
      const response = await request(app)
        .post('/api/draft')
        .send({
          originalEmail: 'Test email for modification'
        });
      
      sessionId = response.body.sessionId;
    });

    it('should make draft shorter', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'shorter'
        })
        .expect(200);

      expect(response.body.draft).toBeDefined();
      expect(response.body.version).toBe(1);
      expect(response.body.totalVersions).toBe(2);
      expect(response.body.modification).toContain('shorter');
    });

    it('should make draft longer', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'longer'
        })
        .expect(200);

      expect(response.body.modification).toContain('longer');
    });

    it('should make draft more professional', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'professional'
        })
        .expect(200);

      expect(response.body.modification).toContain('professional');
    });

    it('should make draft more casual', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'casual'
        })
        .expect(200);

      expect(response.body.modification).toContain('casual');
    });

    it('should handle custom prompts', async () => {
      const customPrompt = 'Make the response more enthusiastic and include emoji';
      
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'custom',
          customPrompt
        })
        .expect(200);

      expect(response.body.modification).toBe(customPrompt);
    });

    it('should require custom prompt for custom modification', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'custom'
        })
        .expect(400);

      expect(response.body.error).toBe('Custom prompt is required for custom modification');
    });

    it('should handle invalid modification type', async () => {
      const response = await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({
          modification: 'invalid'
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid modification type');
    });

    it('should handle non-existent session', async () => {
      const response = await request(app)
        .post('/api/modify/non-existent-session')
        .send({
          modification: 'shorter'
        })
        .expect(404);

      expect(response.body.error).toBe('Session not found');
    });
  });

  describe('Session Management', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/draft')
        .send({
          originalEmail: 'Test email for session management',
          context: 'Test context'
        });
      
      sessionId = response.body.sessionId;
    });

    it('should get session info', async () => {
      const response = await request(app)
        .get(`/api/session/${sessionId}`)
        .expect(200);

      expect(response.body.sessionId).toBe(sessionId);
      expect(response.body.originalEmail).toBe('Test email for session management');
      expect(response.body.context).toBe('Test context');
      expect(response.body.currentDraft).toBeDefined();
      expect(response.body.currentVersion).toBe(0);
      expect(response.body.totalVersions).toBe(1);
    });

    it('should get session history', async () => {
      // Create a few modifications first
      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'shorter' });

      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'professional' });

      const response = await request(app)
        .get(`/api/session/${sessionId}/history`)
        .expect(200);

      expect(response.body.sessionId).toBe(sessionId);
      expect(response.body.versions).toHaveLength(3);
      expect(response.body.versions[0].modification).toBe('initial draft');
      expect(response.body.versions[1].modification).toContain('shorter');
      expect(response.body.versions[2].modification).toContain('professional');
    });

    it('should navigate to previous version', async () => {
      // Create a modification first
      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'shorter' });

      const response = await request(app)
        .post(`/api/session/${sessionId}/navigate`)
        .send({ direction: 'previous' })
        .expect(200);

      expect(response.body.version).toBe(0);
      expect(response.body.canGoPrevious).toBe(false);
      expect(response.body.canGoNext).toBe(true);
    });

    it('should navigate to next version', async () => {
      // Create a modification and navigate back
      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'shorter' });

      await request(app)
        .post(`/api/session/${sessionId}/navigate`)
        .send({ direction: 'previous' });

      const response = await request(app)
        .post(`/api/session/${sessionId}/navigate`)
        .send({ direction: 'next' })
        .expect(200);

      expect(response.body.version).toBe(1);
    });

    it('should navigate to specific version', async () => {
      // Create multiple modifications
      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'shorter' });

      await request(app)
        .post(`/api/modify/${sessionId}`)
        .send({ modification: 'professional' });

      const response = await request(app)
        .post(`/api/session/${sessionId}/navigate`)
        .send({ targetIndex: 0 })
        .expect(200);

      expect(response.body.version).toBe(0);
    });
  });

  describe('Feedback', () => {
    let sessionId: string;
    let versionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/draft')
        .send({
          originalEmail: 'Test email for feedback'
        });
      
      sessionId = response.body.sessionId;

      const historyResponse = await request(app)
        .get(`/api/session/${sessionId}/history`);
      
      versionId = historyResponse.body.versions[0].id;
    });

    it('should save feedback', async () => {
      const response = await request(app)
        .post('/api/feedback')
        .send({
          sessionId,
          versionId,
          feedbackType: 'positive',
          modification: 'make shorter',
          comments: 'Great response!'
        })
        .expect(200);

      expect(response.body.message).toBe('Feedback saved successfully');
      expect(response.body.feedbackId).toBeDefined();
    });

    it('should require all feedback fields', async () => {
      const response = await request(app)
        .post('/api/feedback')
        .send({
          sessionId,
          feedbackType: 'positive'
          // Missing versionId and modification
        })
        .expect(400);

      expect(response.body.error).toBe('Missing required feedback fields');
    });

    it('should get feedback analytics', async () => {
      // Add some feedback first
      await request(app)
        .post('/api/feedback')
        .send({
          sessionId,
          versionId,
          feedbackType: 'positive',
          modification: 'make shorter'
        });

      const response = await request(app)
        .get('/api/analytics/feedback')
        .expect(200);

      expect(response.body.totalFeedback).toBeGreaterThanOrEqual(1);
      expect(response.body.positiveCount).toBeGreaterThanOrEqual(1);
      expect(response.body.commonModifications).toBeDefined();
      expect(response.body.averageTokenUsage).toBeDefined();
    });
  });
});
