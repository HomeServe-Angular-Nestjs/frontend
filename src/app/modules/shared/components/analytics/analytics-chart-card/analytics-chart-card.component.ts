import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { AnalyticsEmptyStateComponent } from "../analytics-empty-state/analytics-empty-state.component";
import { AnalyticsChartHeight, CHART_HEIGHT_CLASS, CARD_CLASS } from "../analytics.tokens";

@Component({
    selector: 'app-analytics-chart-card',
    standalone: true,
    imports: [CommonModule, AnalyticsEmptyStateComponent],
    styles: [`
        :host {
            display: block;
            min-width: 0;
            max-width: 100%;
        }
        :host ::ng-deep [_echarts_instance_] {
            height: 100% !important;
            width: 100% !important;
        }
    `],
    template: `
        <div class="{{ CARD_CLASS }} p-3 sm:p-5 rounded-2xl min-w-0 w-full overflow-hidden">
            <div class="mb-3 md:mb-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
                <div class="min-w-0 flex-1">
                    <h3 class="text-base md:text-lg font-bold text-slate-900 leading-snug">{{ title }}</h3>
                    <p *ngIf="subtitle" class="mt-0.5 text-xs md:text-sm text-slate-500 leading-snug">{{ subtitle }}</p>
                </div>
                <div class="min-w-0 shrink-0">
                    <ng-content select="[app-analytics-toolbar]"></ng-content>
                </div>
            </div>

            <ng-container *ngIf="!isLoading && hasData">
                <div class="w-full min-w-0 overflow-hidden" [ngClass]="heightClass">
                    <ng-content></ng-content>
                </div>
            </ng-container>

            <div *ngIf="isLoading" aria-busy="true"
                class="w-full animate-pulse rounded-xl bg-emerald-50"
                [ngClass]="heightClass"></div>

            <div *ngIf="!isLoading && !hasData" class="w-full min-w-0">
                <app-analytics-empty-state [icon]="emptyIcon" [title]="emptyTitle" [message]="emptyMessage"></app-analytics-empty-state>
            </div>
        </div>
    `,
})
export class AnalyticsChartCardComponent {
    CARD_CLASS = CARD_CLASS;

    @Input() title = '';
    @Input() subtitle = '';
    @Input() height: AnalyticsChartHeight = 'standard';
    @Input() isLoading = false;
    @Input() hasData = false;
    @Input() scrollable = false;

    @Input() emptyIcon = 'fa-solid fa-chart-column';
    @Input() emptyTitle = 'No data yet';
    @Input() emptyMessage = 'Analytics will appear here once data is available.';

    get heightClass(): string {
        return CHART_HEIGHT_CLASS[this.height];
    }
}