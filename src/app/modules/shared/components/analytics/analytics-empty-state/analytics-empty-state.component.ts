import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-analytics-empty-state',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div role="status" class="flex h-40 md:h-56 min-w-0 flex-col items-center justify-center text-center px-4">
            <div class="mb-2.5 flex h-9 w-9 md:h-12 md:w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
                <i class="{{ icon }} text-base md:text-xl"></i>
            </div>
            <p class="text-xs md:text-sm font-semibold text-slate-700">{{ title }}</p>
            <p class="mt-1 max-w-xs text-[11px] md:text-xs text-slate-400 leading-snug">{{ message }}</p>
        </div>
    `,
})
export class AnalyticsEmptyStateComponent {
    @Input() icon = 'fa-solid fa-chart-column';
    @Input() title = 'No data yet';
    @Input() message = 'Analytics will appear here once data is available.';
}