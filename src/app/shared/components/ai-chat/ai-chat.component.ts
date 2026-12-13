import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ElementRef,
    ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AiChatMessage, AiResponse } from './ai-chat.model';
import { AiChatService } from './ai-chat.service';

@Component({
    selector: 'app-ai-chat',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './ai-chat.component.html',
    styleUrl: './ai-chat.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiChatComponent {
    message = '';
    loading = false;
    messages: AiChatMessage[] = [];
    @ViewChild('chatBody')
    private chatBody?: ElementRef<HTMLDivElement>;

    private conversationId = crypto.randomUUID();
    constructor(
        private readonly aiService: AiChatService,
        private readonly changeDetectorRef: ChangeDetectorRef,
    ) { }

    private scrollToBottom(): void {
        requestAnimationFrame(() => {
            const element = this.chatBody?.nativeElement;
            if (element) {
                element.scrollTop = element.scrollHeight;
            }
        });
    }
    newChat(): void {
        if(this.loading)
        {
            return;
        }
        this.conversationId = crypto.randomUUID();
        this.messages = [];
        this.message = '';
        this.changeDetectorRef.markForCheck();
    }
    sendMessage(): void {
        const question = this.message.trim();

        if (!question || this.loading) {
            return;
        }

        this.messages = [
            ...this.messages,
            {
                role: 'user',
                content: question,
                time: new Date(),
            },
        ];
        this.message = '';
        this.loading = true;
        this.changeDetectorRef.markForCheck();

        this.aiService
            .ask(this.conversationId, question)
            .pipe(
                finalize(() => {
                    this.loading = false;
                    this.changeDetectorRef.markForCheck();
                }),
            )
            .subscribe({
                next: (response) => {
                    const answer = this.extractAnswer(response);

                    this.appendAiMessage(
                        answer || 'Chưa nhận được nội dung trả lời. Vui lòng thử lại.',
                    );
                },
                error: () => {
                    this.appendAiMessage(
                        'Không thể nhận phản hồi từ trợ lý lúc này. Vui lòng thử lại sau.',
                    );
                },
            });
    }

    private appendAiMessage(content: string): void {
        this.messages = [
            ...this.messages,
            {
                role: 'ai',
                content,
                time: new Date(),
            },
        ];
        this.changeDetectorRef.markForCheck();
        this.scrollToBottom();
    }

    private extractAnswer(response: AiResponse | string): string {
        if (typeof response === 'string') {
            return response.trim();
        }

        return (
            response.answer?.trim() ||
            response.message?.trim() ||
            ''
        );
    }
}
