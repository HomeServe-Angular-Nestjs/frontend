import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxEchartsModule } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import { ILocationRevenue } from '../../../../../core/models/analytics.model';
import { InrCurrencyPipe } from '../../../../../core/pipes/inr-currency.pipe';
import { AnalyticsChartCardComponent } from '../../analytics/analytics-chart-card/analytics-chart-card.component';
import { ANALYTICS_COLORS } from '../../analytics/analytics.tokens';

@Component({
    selector: 'app-area-by-revenue',
    standalone: true,
    imports: [CommonModule, NgxEchartsModule, AnalyticsChartCardComponent],
    providers: [InrCurrencyPipe],
    template: `
        <app-analytics-chart-card
            title="Revenue by Location"
            subtitle="This month (or last month if none)"
            [height]="'medium'"
            [hasData]="locationData.length > 0"
            emptyTitle="No location data"
            emptyMessage="Revenue by location will appear here once bookings are recorded.">
            <div echarts [options]="chartOption" [autoResize]="true" class="h-full w-full min-w-0"></div>
        </app-analytics-chart-card>
    `,
})
export class RevenueByLocationComponent {
    private readonly _currency = inject(InrCurrencyPipe);

    @Input()
    set data(value: ILocationRevenue[]) {
        this.locationData = value ?? [];
        if (this.locationData.length) {
            this.chartOption = this.getChartOption(this.locationData);
        }
    }

    locationData: ILocationRevenue[] = [];
    chartOption!: EChartsOption;

    getChartOption(data: ILocationRevenue[]): EChartsOption {
        const sorted = [...data];

        const locations = sorted.map(d => d.locationName);
        const revenues = sorted.map(d => d.totalRevenue ?? (d as any).previousRevenue ?? 0);
        const growthColors = sorted.map(d => (d.changePct ?? 0) >= 0 ? ANALYTICS_COLORS.positive : ANALYTICS_COLORS.negative);
        const growthIcons = sorted.map(d => d.changePct == null ? '' : (d.changePct >= 0 ? '↑' : '↓'));

        return {
            tooltip: {
                trigger: 'axis',
                confine: true,
                axisPointer: { type: 'shadow' },
                backgroundColor: '#222',
                borderColor: '#444',
                borderWidth: 1,
                padding: [4, 8],
                textStyle: { color: '#fff', fontSize: 11 },
                formatter: (params: any) => {
                    const idx = params[0].dataIndex;
                    const d = sorted[idx];
                    const rev = revenues[idx];
                    const periodLabel = d.totalRevenue == null && (d as any).previousRevenue != null ? 'Last Month' : 'This Month';
                    const changeHtml = d.changePct != null
                        ? `<br/><span style="color:${growthColors[idx]}">${growthIcons[idx]} ${Math.abs(d.changePct)}%</span>`
                        : '';
                    return `
          <div style="line-height:1.4">
            <strong>${d.locationName.split(',')[3] ?? d.locationName}</strong><br/>
            ${periodLabel}: ${this._currency.transform(rev)}${changeHtml}
          </div>
        `;
                }
            },
            grid: { left: 8, right: 56, top: 12, bottom: 28, containLabel: true },
            xAxis: {
                type: 'value',
                name: 'Revenue (₹)',
                nameLocation: 'middle',
                nameGap: 20,
                axisLabel: { color: '#555', fontWeight: 500, fontSize: 10, hideOverlap: true },
                splitLine: { lineStyle: { type: 'dashed', color: '#E5E7EB' } },
                nameTextStyle: { fontSize: 10, color: '#666' }
            },
            yAxis: {
                type: 'category',
                data: locations,
                inverse: true,
                axisLabel: {
                    color: '#444',
                    fontWeight: 500,
                    fontSize: 11,
                    width: 85,
                    overflow: 'truncate',
                    formatter: (name: string) => name.split(',')[3] ?? name
                },
                axisLine: { show: false },
                axisTick: { show: false }
            },
            series: [
                {
                    type: 'bar',
                    data: revenues,
                    barWidth: 18,
                    label: {
                        show: true,
                        position: 'right',
                        formatter: (params: any) => {
                            const idx = params.dataIndex;
                            const d = sorted[idx];
                            const suffix = d.totalRevenue == null && (d as any).previousRevenue != null ? ' (Last mo)' : '';
                            return `${this._currency.transform(params.value)}${suffix} ${growthIcons[idx]}`.trim();
                        },
                        color: '#111',
                        fontWeight: 500,
                        fontSize: 11
                    },
                    itemStyle: {
                        color: (params: any) => growthColors[params.dataIndex],
                        borderRadius: [0, 12, 12, 0],
                        shadowBlur: 6,
                        shadowColor: 'rgba(0,0,0,0.15)'
                    },
                    barCategoryGap: '60%'
                }
            ]
        };
    }
}