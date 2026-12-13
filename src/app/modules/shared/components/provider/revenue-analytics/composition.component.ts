import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxEchartsModule } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import { IRevenueCompositionData } from '../../../../../core/models/analytics.model';
import { InrCurrencyPipe } from '../../../../../core/pipes/inr-currency.pipe';
import { AnalyticsChartCardComponent } from '../../analytics/analytics-chart-card/analytics-chart-card.component';
import { ANALYTICS_SERIES } from '../../analytics/analytics.tokens';

@Component({
    selector: 'app-revenue-composition-chart',
    imports: [CommonModule, NgxEchartsModule, AnalyticsChartCardComponent],
    providers: [InrCurrencyPipe],
    template: `
        <app-analytics-chart-card
            title="Revenue Composition"
            subtitle="Revenue split by service category"
            [height]="'medium'"
            [hasData]="compositionChartData.length > 0"
            emptyTitle="No composition data"
            emptyMessage="Revenue composition will appear here once transactions are recorded.">
            <div echarts [options]="compositionOptions" [autoResize]="true" class="h-full w-full min-w-0"></div>
        </app-analytics-chart-card>
    `,
})
export class RevenueCompositionChartsComponent {
    private readonly _currency = inject(InrCurrencyPipe);

    @Input()
    set data(value: IRevenueCompositionData[]) {
        this.compositionChartData = value ?? [];
        this.setRevenueCompositionChart();
    }

    compositionOptions: EChartsOption = {};
    compositionChartData: IRevenueCompositionData[] = [];

    private setRevenueCompositionChart() {
        const data = this.compositionChartData.map(item => ({
            name: item.category,
            value: item.totalRevenue
        }));

        this.compositionOptions = {
            tooltip: {
                trigger: 'item',
                confine: true,
                formatter: (params) => {
                    const item = Array.isArray(params) ? params[0] : params;
                    return `${(item as any)?.name ?? ''}: ${this._currency.transform((item as any)?.value ?? 0)}`;
                },
                textStyle: { fontSize: 12 }
            },
            legend: {
                type: 'scroll',
                orient: 'horizontal',
                bottom: 0,
                left: 'center',
                itemGap: 12,
                itemWidth: 10,
                itemHeight: 10,
                textStyle: { color: '#374151', fontSize: 11 }
            },
            series: [
                {
                    name: 'Revenue Source',
                    type: 'pie',
                    radius: ['42%', '68%'],
                    center: ['50%', '40%'],
                    avoidLabelOverlap: true,
                    itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
                    label: { show: false, position: 'center' },
                    emphasis: {
                        itemStyle: {
                            shadowBlur: 10,
                            shadowOffsetX: 0,
                            shadowColor: 'rgba(0,0,0,0.25)'
                        },
                        label: {
                            show: true,
                            formatter: '{b}\n{d}%',
                            fontSize: 12,
                            fontWeight: 'bold',
                            color: '#1e293b'
                        }
                    },
                    labelLine: { show: false },
                    data,
                    color: ANALYTICS_SERIES
                }
            ]
        };
    }
}