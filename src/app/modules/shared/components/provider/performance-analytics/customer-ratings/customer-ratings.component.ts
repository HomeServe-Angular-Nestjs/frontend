import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { EChartsOption } from "echarts";
import { NgxEchartsModule } from 'ngx-echarts';
import { IReviewChartData } from "../../../../../../core/models/analytics.model";
import { AnalyticsChartCardComponent } from "../../../analytics/analytics-chart-card/analytics-chart-card.component";
import { CARD_CLASS } from "../../../analytics/analytics.tokens";

@Component({
  selector: 'app-performance-ratings',
  imports: [CommonModule, NgxEchartsModule, AnalyticsChartCardComponent],
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
  `],
  template: `
    <div class="{{ CARD_CLASS }} p-3 sm:p-5 rounded-2xl min-w-0 w-full overflow-hidden">
      <app-analytics-chart-card
        title="Customer Satisfaction"
        subtitle="Rating distribution & trends"
        [height]="'medium'"
        [hasData]="ratingStats.distributions.length > 0"
        emptyTitle="No ratings yet"
        emptyMessage="Rating distribution will appear here once customers rate your service.">
        <div echarts [options]="barChartOptions" [autoResize]="true" class="h-full w-full min-w-0"></div>
      </app-analytics-chart-card>

      <!-- Recent Reviews -->
      <div class="mt-4 pt-4 md:mt-6 md:pt-6 border-t border-slate-100">
        <h3 class="text-xs md:text-sm font-bold text-slate-700 mb-2.5 md:mb-3 uppercase tracking-wide">Recent Reviews</h3>
        <div class="space-y-2 max-h-44 md:max-h-48 overflow-y-auto custom-scrollbar">
          <ng-container *ngIf="ratingStats.reviews.length; else noReviews">
            <div *ngFor="let review of ratingStats.reviews"
              class="p-2.5 md:p-3 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 hover:from-emerald-50 hover:to-green-100 transition-all duration-200 border border-green-200 min-w-0">
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="font-semibold text-slate-800 text-xs md:text-sm truncate">{{ review.name }}</span>
                <span class="text-green-700 font-bold text-xs md:text-sm tabular-nums shrink-0">{{ review.rating }}★</span>
              </div>
              <p class="text-xs text-slate-600 line-clamp-2 leading-snug break-words [overflow-wrap:anywhere]">{{ review.desc }}</p>
            </div>
          </ng-container>

          <ng-template #noReviews>
            <p class="text-xs md:text-sm text-slate-400 italic">No reviews yet.</p>
          </ng-template>
        </div>
      </div>
    </div>
  `,
})
export class ProviderPerformanceRatingChartComponent {
  CARD_CLASS = CARD_CLASS;

  @Input()
  set data(value: IReviewChartData) {
    this.ratingStats = value ?? this.ratingStats;
    this._setChartOption();
  }

  barChartOptions: EChartsOption = {};
  ratingStats: IReviewChartData = {
    distributions: [],
    reviews: []
  };

  private _setChartOption() {
    const yAxisRatings = [5, 4, 3, 2, 1];
    const seriesData = yAxisRatings.map(rating => {
      const found = this.ratingStats.distributions.find(d => d.rating === rating);
      return found ? found.count : 0;
    });

    this.barChartOptions = {
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        formatter: '{b}<br/>{c} reviews',
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderColor: '#e5e7eb',
        borderWidth: 1,
        textStyle: { color: '#374151', fontSize: 12 }
      },
      grid: { left: 8, right: 20, top: 8, bottom: 8, containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { show: false },
        splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } },
        axisLabel: { color: '#64748b' }
      },
      yAxis: {
        type: 'category',
        data: ['5★', '4★', '3★', '2★', '1★'],
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontWeight: 'bold', fontSize: 13, color: '#475569' }
      },
      series: [{
        name: 'Reviews',
        type: 'bar',
        data: seriesData,
        barWidth: 14,
        label: {
          show: true,
          position: 'right',
          color: '#475569',
          fontWeight: 'bold',
          fontSize: 12,
          formatter: '{c}'
        },
        itemStyle: {
          borderRadius: [0, 10, 10, 0],
          color: (params) => {
            const colors = [
              { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#22c55e' }, { offset: 1, color: '#16a34a' }] },
              { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#16a34a' }, { offset: 1, color: '#15803d' }] },
              { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#4ade80' }, { offset: 1, color: '#22c55e' }] },
              { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#a7f3d0' }, { offset: 1, color: '#22c55e' }] },
              { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#bbf7d0' }, { offset: 1, color: '#16a34a' }] }
            ];
            return colors[params.dataIndex] as any;
          }
        }
      }]
    };
  }
}