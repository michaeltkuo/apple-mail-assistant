import { EmailDraftManager } from './email-draft-manager';
import { UIController } from './ui-controller';

class AIMailAssistant {
  private draftManager: EmailDraftManager;
  private uiController: UIController;

  constructor() {
    this.draftManager = new EmailDraftManager();
    this.uiController = new UIController(this.draftManager);
  }

  async initialize(): Promise<void> {
    try {
      await this.uiController.initialize();
      console.log('AI Mail Assistant initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AI Mail Assistant:', error);
    }
  }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', async () => {
  const app = new AIMailAssistant();
  await app.initialize();
});

// Export for potential use in Apple Mail extension
(window as any).AIMailAssistant = AIMailAssistant;
