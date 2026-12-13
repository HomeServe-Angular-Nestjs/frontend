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
        <div class="group h-full bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-sm transition-shadow duration-200 hover:shadow-md min-w-0 overflow-hidden flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between gap-1.5 min-w-0">
                <div class="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br shadow-sm"
                    [ngClass]="iconColor || TONE_ICON_CLASS[tone]">
                    <i class="{{ icon }} text-white text-[11px] sm:text-xs"></i>
                </div>
                <span *ngIf="badge" class="shrink-0 whitespace-nowrap px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold"
                    [ngClass]="badgeClass || TONE_BADGE_CLASS[tone]">
                    {{ badge }}
                </span>
            </div>

            <h3 class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-snug">
                {{ label }}
            </h3>

            <div class="flex items-baseline gap-1 tabular-nums">
                <span *ngIf="unit === '₹'" class="text-xl sm:text-2xl font-extrabold text-slate-900">₹</span>
                <span class="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">{{ value }}</span>
                <span *ngIf="unit && unit !== '₹'" class="text-xs sm:text-base font-semibold text-emerald-700">{{ unit }}</span>
            </div>

            <p *ngIf="description" class="flex items-center gap-1.5 text-[11px] text-slate-500 leading-snug line-clamp-2 mt-auto">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                <span class="min-w-0">{{ description }}</span>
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