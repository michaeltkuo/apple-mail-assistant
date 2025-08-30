import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Database } from '../database/database';
import { OpenAIService } from './openai-service';
import { EmailDraftController } from './email-draft-controller';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize services
const database = new Database();
const openAIService = new OpenAIService();
const emailDraftController = new EmailDraftController(database, openAIService);

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Email drafting endpoints
app.post('/api/draft', emailDraftController.createDraft.bind(emailDraftController));
app.post('/api/modify/:sessionId', emailDraftController.modifyDraft.bind(emailDraftController));
app.get('/api/session/:sessionId', emailDraftController.getSession.bind(emailDraftController));
app.get('/api/session/:sessionId/history', emailDraftController.getSessionHistory.bind(emailDraftController));
app.post('/api/session/:sessionId/navigate', emailDraftController.navigateHistory.bind(emailDraftController));

// Feedback and analytics
app.post('/api/feedback', emailDraftController.saveFeedback.bind(emailDraftController));
app.get('/api/analytics/feedback', emailDraftController.getFeedbackAnalytics.bind(emailDraftController));

// Initialize database and start server
async function startServer() {
  try {
    await database.initialize();
    console.log('Database initialized successfully');
    
    app.listen(port, () => {
      console.log(`AI Mail Assistant API server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
