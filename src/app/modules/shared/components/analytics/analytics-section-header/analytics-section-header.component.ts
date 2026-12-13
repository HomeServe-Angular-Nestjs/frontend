import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-analytics-section-header',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="mb-3 md:mb-5 flex flex-wrap items-end justify-between gap-2 md:gap-4">
            <div class="min-w-0">
                <p *ngIf="eyebrow" class="mb-0.5 text-[11px] md:text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    {{ eyebrow }}
                </p>
                <h2 class="text-base md:text-xl font-bold text-slate-900">{{ title }}</h2>
                <p *ngIf="subtitle" class="hidden md:block mt-1 text-sm text-slate-500">{{ subtitle }}</p>
            </div>
            <div class="shrink-0">
                <ng-content></ng-content>
            </div>
        </div>
    `,
})
export class AnalyticsSectionHeaderComponent {
    @Input() eyebrow?: string;
    @Input() title = '';
    @Input() subtitle?: string;
}