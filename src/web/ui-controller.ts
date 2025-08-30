import { EmailDraftManager, DraftResponse, VersionInfo } from './email-draft-manager';

export class UIController {
  private draftManager: EmailDraftManager;
  private currentDraft: string = '';
  private currentVersion: number = 0;
  private totalVersions: number = 0;
  private versionHistory: VersionInfo[] = [];

  constructor(draftManager: EmailDraftManager) {
    this.draftManager = draftManager;
  }

  async initialize(): Promise<void> {
    this.createUI();
    this.attachEventListeners();
  }

  private createUI(): void {
    const container = document.getElementById('ai-mail-assistant') || document.body;
    
    container.innerHTML = `
      <div class="ai-mail-assistant">
        <style>
          .ai-mail-assistant {
            max-width: 800px;
            margin: 20px auto;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: #f9f9f9;
            border-radius: 12px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .section {
            margin-bottom: 20px;
            padding: 15px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          }
          .input-group {
            margin-bottom: 15px;
          }
          .input-group label {
            display: block;
            margin-bottom: 5px;
            font-weight: 600;
            color: #333;
          }
          textarea, input, select {
            width: 100%;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 6px;
            font-size: 14px;
            box-sizing: border-box;
          }
          textarea {
            min-height: 120px;
            resize: vertical;
          }
          .button-group {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 15px;
          }
          button {
            padding: 10px 16px;
            border: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s;
          }
          .btn-primary {
            background: #007AFF;
            color: white;
          }
          .btn-primary:hover {
            background: #0056b3;
          }
          .btn-secondary {
            background: #6c757d;
            color: white;
          }
          .btn-secondary:hover {
            background: #545b62;
          }
          .btn-success {
            background: #28a745;
            color: white;
          }
          .btn-success:hover {
            background: #1e7e34;
          }
          .btn-warning {
            background: #ffc107;
            color: #212529;
          }
          .btn-warning:hover {
            background: #e0a800;
          }
          button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .draft-output {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 6px;
            padding: 15px;
            margin: 15px 0;
            white-space: pre-wrap;
            font-family: inherit;
            line-height: 1.5;
          }
          .version-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
            padding: 8px 12px;
            background: #e9ecef;
            border-radius: 6px;
            font-size: 13px;
            color: #6c757d;
          }
          .loading {
            opacity: 0.6;
            pointer-events: none;
          }
          .error {
            color: #dc3545;
            background: #f8d7da;
            border: 1px solid #f5c6cb;
            border-radius: 6px;
            padding: 10px;
            margin: 10px 0;
          }
          .success {
            color: #155724;
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 6px;
            padding: 10px;
            margin: 10px 0;
          }
          .history-item {
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 6px;
            margin-bottom: 10px;
            cursor: pointer;
            transition: background-color 0.2s;
          }
          .history-item:hover {
            background-color: #f8f9fa;
          }
          .history-item.current {
            background-color: #e3f2fd;
            border-color: #2196f3;
          }
          .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.5);
          }
          .modal-content {
            background-color: white;
            margin: 15% auto;
            padding: 20px;
            border-radius: 8px;
            width: 80%;
            max-width: 500px;
          }
          .close {
            color: #aaa;
            float: right;
            font-size: 28px;
            font-weight: bold;
            cursor: pointer;
          }
          .close:hover {
            color: black;
          }
        </style>

        <h1>AI Mail Assistant</h1>
        
        <div class="section">
          <h2>Draft Email Reply</h2>
          <div class="input-group">
            <label for="original-email">Original Email:</label>
            <textarea id="original-email" placeholder="Paste the original email here..."></textarea>
          </div>
          <div class="input-group">
            <label for="context">Additional Context (optional):</label>
            <textarea id="context" placeholder="Any additional context or instructions..."></textarea>
          </div>
          <div class="input-group">
            <label for="tone">Initial Tone:</label>
            <select id="tone">
              <option value="">Default</option>
              <option value="professional">Professional</option>
              <option value="casual">Casual</option>
              <option value="formal">Formal</option>
              <option value="friendly">Friendly</option>
            </select>
          </div>
          <div class="input-group">
            <label for="length">Initial Length:</label>
            <select id="length">
              <option value="">Default</option>
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>
          <button id="draft-btn" class="btn-primary">Draft Email</button>
        </div>

        <div id="draft-section" class="section" style="display: none;">
          <h2>Generated Draft</h2>
          <div id="version-info" class="version-info"></div>
          <div id="draft-output" class="draft-output"></div>
          
          <div class="button-group">
            <button id="shorter-btn" class="btn-secondary">Make Shorter</button>
            <button id="longer-btn" class="btn-secondary">Make Longer</button>
            <button id="professional-btn" class="btn-secondary">More Professional</button>
            <button id="casual-btn" class="btn-secondary">More Casual</button>
            <button id="rewrite-btn" class="btn-warning">Re-write Prompt</button>
          </div>
          
          <div class="button-group">
            <button id="prev-btn" class="btn-secondary" disabled>Previous</button>
            <button id="next-btn" class="btn-secondary" disabled>Next</button>
            <button id="history-btn" class="btn-secondary">View History</button>
            <button id="copy-btn" class="btn-success">Copy to Clipboard</button>
          </div>
        </div>

        <div id="messages"></div>

        <!-- Custom Prompt Modal -->
        <div id="custom-prompt-modal" class="modal">
          <div class="modal-content">
            <span class="close">&times;</span>
            <h3>Custom Re-write Prompt</h3>
            <div class="input-group">
              <label for="custom-prompt">Enter your custom instructions:</label>
              <textarea id="custom-prompt" placeholder="e.g., Make it more enthusiastic and include technical details..."></textarea>
            </div>
            <div class="button-group">
              <button id="apply-custom-prompt" class="btn-primary">Apply</button>
              <button id="cancel-custom-prompt" class="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>

        <!-- History Modal -->
        <div id="history-modal" class="modal">
          <div class="modal-content">
            <span class="close">&times;</span>
            <h3>Version History</h3>
            <div id="history-list"></div>
          </div>
        </div>
      </div>
    `;
  }

  private attachEventListeners(): void {
    // Main draft button
    document.getElementById('draft-btn')?.addEventListener('click', this.handleDraftEmail.bind(this));

    // Modification buttons
    document.getElementById('shorter-btn')?.addEventListener('click', () => this.handleModification('shorter'));
    document.getElementById('longer-btn')?.addEventListener('click', () => this.handleModification('longer'));
    document.getElementById('professional-btn')?.addEventListener('click', () => this.handleModification('professional'));
    document.getElementById('casual-btn')?.addEventListener('click', () => this.handleModification('casual'));
    document.getElementById('rewrite-btn')?.addEventListener('click', this.showCustomPromptModal.bind(this));

    // Navigation buttons
    document.getElementById('prev-btn')?.addEventListener('click', () => this.handleNavigation('previous'));
    document.getElementById('next-btn')?.addEventListener('click', () => this.handleNavigation('next'));
    document.getElementById('history-btn')?.addEventListener('click', this.showHistoryModal.bind(this));
    document.getElementById('copy-btn')?.addEventListener('click', this.copyToClipboard.bind(this));

    // Modal buttons
    document.getElementById('apply-custom-prompt')?.addEventListener('click', this.handleCustomPrompt.bind(this));
    document.getElementById('cancel-custom-prompt')?.addEventListener('click', this.hideCustomPromptModal.bind(this));

    // Modal close buttons
    document.querySelectorAll('.close').forEach(closeBtn => {
      closeBtn.addEventListener('click', this.hideAllModals.bind(this));
    });

    // Click outside modal to close
    window.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains('modal')) {
        this.hideAllModals();
      }
    });
  }

  private async handleDraftEmail(): Promise<void> {
    const originalEmail = (document.getElementById('original-email') as HTMLTextAreaElement).value.trim();
    const context = (document.getElementById('context') as HTMLTextAreaElement).value.trim();
    const tone = (document.getElementById('tone') as HTMLSelectElement).value;
    const length = (document.getElementById('length') as HTMLSelectElement).value;

    if (!originalEmail) {
      this.showMessage('Please enter the original email.', 'error');
      return;
    }

    this.setLoading(true);
    this.clearMessages();

    try {
      const response = await this.draftManager.createDraft(
        originalEmail,
        context || undefined,
        tone || undefined,
        length || undefined
      );

      this.displayDraft(response);
      this.showMessage('Draft created successfully!', 'success');
    } catch (error) {
      this.showMessage(`Error creating draft: ${(error as Error).message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  }

  private async handleModification(type: string): Promise<void> {
    this.setLoading(true);
    this.clearMessages();

    try {
      let response: DraftResponse;

      switch (type) {
        case 'shorter':
          response = await this.draftManager.makeItShorter();
          break;
        case 'longer':
          response = await this.draftManager.makeItLonger();
          break;
        case 'professional':
          response = await this.draftManager.makeItProfessional();
          break;
        case 'casual':
          response = await this.draftManager.makeItCasual();
          break;
        default:
          throw new Error('Unknown modification type');
      }

      this.displayDraft(response);
      this.showMessage(`Draft modified successfully: ${response.modification}`, 'success');
    } catch (error) {
      this.showMessage(`Error modifying draft: ${(error as Error).message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  }

  private async handleNavigation(direction: 'previous' | 'next'): Promise<void> {
    this.setLoading(true);
    this.clearMessages();

    try {
      const response = await this.draftManager.navigateHistory(direction);
      this.displayDraft(response);
      this.showMessage(`Navigated to ${direction} version`, 'success');
    } catch (error) {
      this.showMessage(`Error navigating: ${(error as Error).message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  }

  private async handleCustomPrompt(): Promise<void> {
    const customPrompt = (document.getElementById('custom-prompt') as HTMLTextAreaElement).value.trim();

    if (!customPrompt) {
      this.showMessage('Please enter a custom prompt.', 'error');
      return;
    }

    this.hideCustomPromptModal();
    this.setLoading(true);
    this.clearMessages();

    try {
      const response = await this.draftManager.rewriteWithPrompt(customPrompt);
      this.displayDraft(response);
      this.showMessage('Draft rewritten with custom prompt!', 'success');
      
      // Clear the custom prompt
      (document.getElementById('custom-prompt') as HTMLTextAreaElement).value = '';
    } catch (error) {
      this.showMessage(`Error rewriting draft: ${(error as Error).message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  }

  private displayDraft(response: DraftResponse): void {
    this.currentDraft = response.draft;
    this.currentVersion = response.version;
    this.totalVersions = response.totalVersions;

    // Show draft section
    const draftSection = document.getElementById('draft-section');
    if (draftSection) {
      draftSection.style.display = 'block';
    }

    // Update draft content
    const draftOutput = document.getElementById('draft-output');
    if (draftOutput) {
      draftOutput.textContent = this.currentDraft;
    }

    // Update version info
    const versionInfo = document.getElementById('version-info');
    if (versionInfo) {
      versionInfo.innerHTML = `
        <span>Version ${this.currentVersion + 1} of ${this.totalVersions}</span>
        <span>Session: ${response.sessionId}</span>
      `;
    }

    // Update navigation buttons
    const prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
    const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
    
    if (prevBtn) {
      prevBtn.disabled = response.canGoPrevious === false || this.currentVersion === 0;
    }
    if (nextBtn) {
      nextBtn.disabled = response.canGoNext === false || this.currentVersion === this.totalVersions - 1;
    }
  }

  private showCustomPromptModal(): void {
    const modal = document.getElementById('custom-prompt-modal');
    if (modal) {
      modal.style.display = 'block';
    }
  }

  private hideCustomPromptModal(): void {
    const modal = document.getElementById('custom-prompt-modal');
    if (modal) {
      modal.style.display = 'none';
    }
  }

  private async showHistoryModal(): Promise<void> {
    try {
      const history = await this.draftManager.getSessionHistory();
      this.versionHistory = history.versions;

      const modal = document.getElementById('history-modal');
      const historyList = document.getElementById('history-list');
      
      if (modal && historyList) {
        historyList.innerHTML = this.versionHistory.map((version, index) => `
          <div class="history-item ${index === this.currentVersion ? 'current' : ''}" 
               data-index="${index}">
            <strong>Version ${index + 1}</strong> - ${version.modification}
            <br>
            <small>${new Date(version.createdAt).toLocaleString()}</small>
            <br>
            <small>${version.content.substring(0, 100)}...</small>
          </div>
        `).join('');

        // Add click listeners for history items
        historyList.querySelectorAll('.history-item').forEach(item => {
          item.addEventListener('click', () => {
            const index = parseInt((item as HTMLElement).dataset.index || '0');
            this.navigateToVersion(index);
            this.hideAllModals();
          });
        });

        modal.style.display = 'block';
      }
    } catch (error) {
      this.showMessage(`Error loading history: ${(error as Error).message}`, 'error');
    }
  }

  private async navigateToVersion(index: number): Promise<void> {
    this.setLoading(true);
    this.clearMessages();

    try {
      const response = await this.draftManager.navigateHistory(index);
      this.displayDraft(response);
      this.showMessage(`Navigated to version ${index + 1}`, 'success');
    } catch (error) {
      this.showMessage(`Error navigating to version: ${(error as Error).message}`, 'error');
    } finally {
      this.setLoading(false);
    }
  }

  private hideAllModals(): void {
    document.querySelectorAll('.modal').forEach(modal => {
      (modal as HTMLElement).style.display = 'none';
    });
  }

  private async copyToClipboard(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.currentDraft);
      this.showMessage('Draft copied to clipboard!', 'success');
    } catch (error) {
      this.showMessage('Failed to copy to clipboard', 'error');
    }
  }

  private setLoading(loading: boolean): void {
    const container = document.querySelector('.ai-mail-assistant');
    if (container) {
      if (loading) {
        container.classList.add('loading');
      } else {
        container.classList.remove('loading');
      }
    }
  }

  private showMessage(message: string, type: 'success' | 'error'): void {
    const messagesContainer = document.getElementById('messages');
    if (messagesContainer) {
      const messageDiv = document.createElement('div');
      messageDiv.className = type;
      messageDiv.textContent = message;
      messagesContainer.appendChild(messageDiv);

      // Auto-remove after 5 seconds
      setTimeout(() => {
        messageDiv.remove();
      }, 5000);
    }
  }

  private clearMessages(): void {
    const messagesContainer = document.getElementById('messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }
  }
}
