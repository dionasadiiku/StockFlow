
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from './api.service';
import { marked } from 'marked';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

@Component({
  selector: 'app-assistant-widget',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  template: `
    @if (isOpen()) {
      <section class="chat-panel">
        <header class="chat-header">
          <div class="assistant-info">
            <div class="avatar">
              <mat-icon>smart_toy</mat-icon>
            </div>
            <div>
              <h3>StockFlow AI</h3>
              <span class="status">Online assistant</span>
            </div>
          </div>

          <div class="header-actions">
            <button type="button" (click)="isOpen.set(false)"
              aria-label="Close assistant">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </header>

        <div class="chat-messages">
          @for (message of messages(); track $index) {
            <div class="message-row" [class.user-row]="message.role === 'user'">
              @if (message.role === 'assistant') {
                <div class="message-avatar">
                  <mat-icon>smart_toy</mat-icon>
                </div>
              }

@if (message.role === 'assistant') {
  <div
    class="message assistant-message"
    [innerHTML]="renderMarkdown(message.content)">
  </div>
} @else {
  <div class="message user-message">
    {{ message.content }}
  </div>
}
            </div>
          }

          @if (sending()) {
            <div class="message-row">
              <div class="message-avatar">
                <mat-icon>smart_toy</mat-icon>
              </div>
              <div class="message assistant-message typing">
                <span></span><span></span><span></span>
              </div>
            </div>
          }
        </div>

        @if (messages().length === 1) {
          <div class="suggestions">
            <span>Try asking</span>
            <button type="button"
              (click)="askSuggested('Give me an overview of my inventory.')">
              Inventory overview
            </button>
            <button type="button"
              (click)="askSuggested('Which products have low stock?')">
              Low-stock products
            </button>
            <button type="button"
              (click)="askSuggested('Search for Logitech Mouse.')">
              Search products
            </button>
          </div>
        }

        <form class="chat-input" (ngSubmit)="sendMessage()">
          <input
            type="text"
            name="question"
            [(ngModel)]="draft"
            placeholder="Ask StockFlow AI..."
            autocomplete="off"
            [disabled]="sending()"
          />

          <button type="submit"
            [disabled]="sending() || !draft.trim()"
            aria-label="Send message">
            <mat-icon>send</mat-icon>
          </button>
        </form>

        <div class="chat-footer">
          AI responses may contain mistakes. Verify important information.
        </div>
      </section>
    } @else {
      <button class="assistant-launcher" type="button"
        (click)="isOpen.set(true)"
        aria-label="Open StockFlow AI">
        <mat-icon>smart_toy</mat-icon>
        <span>Ask AI</span>
      </button>
    }
  `,
  styles: [`
    :host {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 1000;
      font-family: inherit;
    }

    .assistant-launcher {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 13px 20px;
      border: none;
      border-radius: 30px;
      background: #4f46e5;
      color: white;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 5px 20px rgba(79, 70, 229, 0.3);
      transition: transform 0.2s, background 0.2s;
    }

    .assistant-launcher:hover {
      background: #4338ca;
      transform: translateY(-2px);
    }

    .chat-panel {
      width: 390px;
      height: min(560px, calc(100dvh - 48px));
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 12px 45px rgba(15, 23, 42, 0.2);
      color: #1e293b;
    }

    .chat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 15px 18px;
      background: #111827;
      color: white;
    }

    .assistant-info {
      display: flex;
      align-items: center;
      gap: 11px;
    }

    .avatar {
      width: 38px;
      height: 38px;
      display: grid;
      place-items: center;
      border-radius: 11px;
      background: #3730a3;
    }

    .chat-header h3 {
      margin: 0 0 3px;
      font-size: 15px;
    }

    .status {
      color: #86efac;
      font-size: 11px;
    }

    .header-actions button {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: white;
      cursor: pointer;
    }

    .header-actions button:hover {
      background: #374151;
    }

    .chat-messages {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 15px;
      padding: 18px;
      overflow-y: auto;
      background: #f8fafc;
    }

    .message-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }

    .user-row {
      justify-content: flex-end;
    }

    .message-avatar {
      flex-shrink: 0;
      width: 27px;
      height: 27px;
      display: grid;
      place-items: center;
      border-radius: 8px;
      background: #e0e7ff;
      color: #4f46e5;
    }

    .message-avatar mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }

    .message {
      max-width: 84%;
      padding: 11px 13px;
      border-radius: 12px;
      font-size: 13px;
      line-height: 1.6;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .assistant-message {
      background: white;
      border: 1px solid #e2e8f0;
      border-top-left-radius: 4px;
    }

    .user-message {
      background: #4f46e5;
      color: white;
      border-top-right-radius: 4px;
    }

    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      padding: 0 17px 12px;
      background: #f8fafc;
    }

    .suggestions span {
      width: 100%;
      color: #64748b;
      font-size: 11px;
      font-weight: 600;
    }

    .suggestions button {
      padding: 7px 10px;
      border: 1px solid #c7d2fe;
      border-radius: 20px;
      background: white;
      color: #4338ca;
      font-size: 11px;
      cursor: pointer;
    }

    .suggestions button:hover {
      background: #eef2ff;
    }

    .chat-input {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 14px;
      border-top: 1px solid #e2e8f0;
      background: white;
    }

    .chat-input input {
      flex: 1;
      min-width: 0;
      padding: 11px 13px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      outline: none;
      font-size: 13px;
    }

    .chat-input input:focus {
      border-color: #818cf8;
    }

    .chat-input button {
      width: 39px;
      height: 39px;
      display: grid;
      place-items: center;
      border: none;
      border-radius: 10px;
      background: #4f46e5;
      color: white;
      cursor: pointer;
    }

    .chat-input button:disabled {
      background: #a5b4fc;
      cursor: not-allowed;
    }

    .chat-footer {
      padding: 0 12px 10px;
      background: white;
      color: #94a3b8;
      font-size: 10px;
      text-align: center;
    }

    .typing {
      display: flex;
      gap: 4px;
      padding: 15px;
    }

    .typing span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #818cf8;
      animation: pulse 1s infinite alternate;
    }

    .typing span:nth-child(2) {
      animation-delay: 0.2s;
    }

    .typing span:nth-child(3) {
      animation-delay: 0.4s;
    }

    @keyframes pulse {
      from { opacity: 0.3; transform: translateY(0); }
      to { opacity: 1; transform: translateY(-4px); }
    }

    :host ::ng-deep .assistant-message p {
  margin: 0 0 8px;
}

:host ::ng-deep .assistant-message p:last-child {
  margin-bottom: 0;
}

:host ::ng-deep .assistant-message ul,
:host ::ng-deep .assistant-message ol {
  padding-left: 20px;
  margin: 8px 0;
}

:host ::ng-deep .assistant-message h1,
:host ::ng-deep .assistant-message h2,
:host ::ng-deep .assistant-message h3 {
  margin: 10px 0 6px;
  font-size: 14px;
  font-weight: 700;
}

:host ::ng-deep .assistant-message pre {
  padding: 10px;
  overflow-x: auto;
  border-radius: 8px;
  background: #f1f5f9;
}

:host ::ng-deep .assistant-message table {
  width: 100%;
  border-collapse: collapse;
}

:host ::ng-deep .assistant-message th,
:host ::ng-deep .assistant-message td {
  padding: 6px;
  border: 1px solid #e2e8f0;
  text-align: left;
}

    @media (max-width: 480px) {
      :host {
        right: 10px;
        bottom: 10px;
      }

      .chat-panel {
        width: calc(100vw - 20px);
        height: calc(100dvh - 20px);
      }
    }
  `]
})
export class AssistantWidget {
  private api = inject(ApiService);

  isOpen = signal(false);
  sending = signal(false);

  draft = '';

  messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hello! I am your StockFlow Assistant. Ask me about your inventory, products or low-stock items.'
    }
  ]);

sendMessage() {
  const question = this.draft.trim();

  if (!question || this.sending()) {
    return;
  }

  // Merr mesazhet e mëparshme, pa mesazhin fillestar të mirëseardhjes.
  const history = this.messages()
    .slice(1)
    .slice(-20);

  this.messages.update(messages => [
    ...messages,
    { role: 'user', content: question }
  ]);

  this.draft = '';
  this.sending.set(true);

  this.api.askAssistant(question, history).subscribe({
    next: response => {
      this.messages.update(messages => [
        ...messages,
        { role: 'assistant', content: response.answer }
      ]);
      this.sending.set(false);
    },
    error: error => {
      console.error('Assistant request failed:', error);

      this.messages.update(messages => [
        ...messages,
        {
          role: 'assistant',
          content: 'Sorry, I could not process your request. Please try again.'
        }
      ]);

      this.sending.set(false);
    }
  });
}

  askSuggested(question: string) {
    this.draft = question;
    this.sendMessage();
  }

  renderMarkdown(content: string): string {
  return marked.parse(content, { async: false }) as string;
}
}
