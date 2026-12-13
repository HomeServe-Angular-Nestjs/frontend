import { Component, inject, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxEchartsModule } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import type { EChartsType } from 'echarts/core';
import { IRevenueTrendData, RevenueChartView } from '../../../../../core/models/analytics.model';
import { AnalyticService } from '../../../../../core/services/analytics.service';
import { Subject, takeUntil } from 'rxjs';
import { AnalyticsChartCardComponent } from '../../analytics/analytics-chart-card/analytics-chart-card.component';
import { ANALYTICS_COLORS } from '../../analytics/analytics.tokens';

@Component({
    selector: 'app-revenue-trend-chart',
    imports: [CommonModule, NgxEchartsModule, AnalyticsChartCardComponent],
    template: `
        <app-analytics-chart-card
            title="Revenue Trend Over Time"
            subtitle="Compare your revenue against the platform average"
            [height]="'medium'"
            [scrollable]="true"
            [isLoading]="(isLoading$ | async) === true"
            [hasData]="revenueTrendData.labels.length > 0">

            <div app-analytics-toolbar class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                    *ngFor="let view of viewOptions"
                    type="button"
                    (click)="onViewChange(view)"
                    class="rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition"
                    [class.bg-emerald-600]="currentView === view"
                    [class.text-white]="currentView === view"
                    [class.bg-slate-100]="currentView !== view"
                    [class.text-slate-600]="currentView !== view">
                    {{ view | titlecase }}
                </button>
            </div>

            <div echarts [options]="chartOptions" [autoResize]="true" (chartInit)="onChartInit($event)"
                class="h-full w-full min-w-0"></div>
        </app-analytics-chart-card>
    `,
})
export class RevenueTrendChartComponent implements OnDestroy {
    private readonly _analyticService = inject(AnalyticService);
    private readonly _destroy$ = new Subject<void>();

    @Input()
    set data(value: IRevenueTrendData) {
        this.revenueTrendData = value ?? { providerRevenue: [], platformAvg: [], labels: [] };
        this.setChartOptions();
    }

    isLoading$ = new Subject<boolean>();
    private _chartInstance?: EChartsType;

    chartOptions: EChartsOption = {};
    viewOptions: RevenueChartView[] = ['monthly', 'quarterly', 'yearly'];
    currentView: RevenueChartView = 'monthly';
    revenueTrendData: IRevenueTrendData = { providerRevenue: [], platformAvg: [], labels: [] };

    onChartInit(ec: EChartsType) {
        this._chartInstance = ec;
        setTimeout(() => this._chartInstance?.resize(), 0);
    }

    onViewChange(view: RevenueChartView) {
        if (view === this.currentView) return;
        this.currentView = view;
        this.isLoading$.next(true);
        this._analyticService.getRevenueTrend(view).pipe(takeUntil(this._destroy$)).subscribe({
            next: (res) => {
                this.revenueTrendData = res?.data ?? { providerRevenue: [], platformAvg: [], labels: [] };
                this.setChartOptions();
                this.isLoading$.next(false);
                setTimeout(() => this._chartInstance?.resize(), 0);
            },
            error: () => {
                this.isLoading$.next(false);
            },
        });
    }

    private setChartOptions() {
        this.chartOptions = {
            tooltip: {
                trigger: 'axis',
                confine: true,
                backgroundColor: ANALYTICS_COLORS.providerStrong,
                textStyle: { color: '#fff', fontSize: 12 },
            },
            legend: { data: ['Your Revenue', 'Platform Average'], top: 4, itemGap: 14, textStyle: { fontSize: 11 } },
            grid: { left: 10, right: 16, top: 34, bottom: 10, containLabel: true },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: this.revenueTrendData.labels,
                axisLine: { lineStyle: { color: ANALYTICS_COLORS.axis } },
                axisLabel: { color: ANALYTICS_COLORS.text, fontSize: 11 },
            },
            yAxis: {
                type: 'value',
                axisLine: { lineStyle: { color: ANALYTICS_COLORS.axis } },
                splitLine: { lineStyle: { color: ANALYTICS_COLORS.grid } },
            },
            series: [
                {
                    name: 'Your Revenue',
                    type: 'line',
                    data: this.revenueTrendData.providerRevenue,
                    smooth: true,
                    lineStyle: { width: 3, color: ANALYTICS_COLORS.provider },
                    areaStyle: { color: 'rgba(16,185,129,0.15)' },
                    symbol: 'circle',
                    symbolSize: 6,
                    itemStyle: { color: ANALYTICS_COLORS.provider, borderColor: '#fff', borderWidth: 2 },
                    animationDuration: 800,
                    animationEasing: 'cubicOut',
                },
                {
                    name: 'Platform Average',
                    type: 'line',
                    data: this.revenueTrendData.platformAvg,
                    smooth: true,
                    lineStyle: { width: 2, color: ANALYTICS_COLORS.platformSoft, type: 'dashed' },
                    symbol: 'none',
                    animationDuration: 800,
                    animationEasing: 'cubicOut',
                },
            ],
        };
    }

    ngOnDestroy(): void {
        this._destroy$.next();
        this._destroy$.complete();
    }
}