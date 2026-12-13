import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type InsightTone = 'info' | 'positive' | 'negative';

const TONE_CLASS: Record<InsightTone, { box: string; icon: string; text: string }> = {
    info: {
        box: 'bg-emerald-50/60 ring-emerald-100',
        icon: 'bg-emerald-100 text-emerald-600',
        text: 'text-emerald-900',
    },
    positive: {
        box: 'bg-emerald-50/60 ring-emerald-100',
        icon: 'bg-emerald-100 text-emerald-600',
        text: 'text-emerald-900',
    },
    negative: {
        box: 'bg-red-50/60 ring-red-100',
        icon: 'bg-red-100 text-red-600',
        text: 'text-red-900',
    },
};

@Component({
    selector: 'app-analytics-insight-card',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="flex items-start gap-2.5 md:gap-3 rounded-xl md:rounded-2xl p-2.5 md:p-4 ring-1 min-w-0"
            [ngClass]="classes.box" role="status">
            <div class="flex h-7 w-7 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full"
                [ngClass]="classes.icon">
                <i class="{{ icon }} text-xs md:text-sm"></i>
            </div>
            <p class="text-xs md:text-sm leading-snug min-w-0 flex-1" [ngClass]="classes.text">{{ text }}</p>
        </div>
    `,
})
export class AnalyticsInsightCardComponent {
    @Input() text = '';
    @Input() icon = 'fa-solid fa-lightbulb';
    @Input() tone: InsightTone = 'info';

    get classes() {
        return TONE_CLASS[this.tone];
    }
}