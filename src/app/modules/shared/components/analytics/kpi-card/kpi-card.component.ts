import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type KpiTone = 'positive' | 'negative' | 'neutral' | 'warning' | 'info';

const TONE_BADGE_CLASS: Record<KpiTone, string> = {
    positive: 'bg-emerald-100 text-emerald-700',
    negative: 'bg-red-100 text-red-700',
    warning: 'bg-amber-100 text-amber-700',
    neutral: 'bg-slate-100 text-slate-600',
    info: 'bg-emerald-100 text-emerald-700',
};

const TONE_ICON_CLASS: Record<KpiTone, string> = {
    positive: 'from-emerald-400 to-emerald-600',
    negative: 'from-red-400 to-red-600',
    warning: 'from-amber-400 to-amber-600',
    neutral: 'from-slate-400 to-slate-600',
    info: 'from-emerald-400 to-emerald-600',
};

@Component({
    selector: 'app-kpi-card',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="group bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-sm transition-shadow duration-200 hover:shadow-md">
            <div class="mb-2.5 sm:mb-3 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                    <div class="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm"
                        [ngClass]="iconColor || TONE_ICON_CLASS[tone]">
                        <i class="{{ icon }} text-white text-xs sm:text-sm"></i>
                    </div>
                    <h3 class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
                        {{ label }}
                    </h3>
                </div>
                <span *ngIf="badge" class="shrink-0 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold"
                    [ngClass]="badgeClass || TONE_BADGE_CLASS[tone]">
                    {{ badge }}
                </span>
            </div>

            <div class="flex items-baseline gap-1 tabular-nums">
                <span *ngIf="unit === '₹'" class="text-lg sm:text-2xl font-bold text-slate-900">₹</span>
                <span class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{{ value }}</span>
                <span *ngIf="unit && unit !== '₹'" class="text-sm sm:text-base font-semibold text-emerald-700">{{ unit }}</span>
            </div>

            <p *ngIf="description" class="mt-1.5 sm:mt-2 flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 truncate">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                <span class="truncate">{{ description }}</span>
            </p>
        </div>
    `,
})
export class KpiCardComponent {
    TONE_BADGE_CLASS = TONE_BADGE_CLASS;
    TONE_ICON_CLASS = TONE_ICON_CLASS;

    @Input() label = '';
    @Input() value: string | number = '';
    @Input() unit?: string;
    @Input() icon = 'fa-solid fa-chart-simple';
    @Input() iconColor?: string;
    @Input() badge?: string;
    @Input() badgeClass?: string;
    @Input() description?: string;
    @Input() tone: KpiTone = 'info';
}