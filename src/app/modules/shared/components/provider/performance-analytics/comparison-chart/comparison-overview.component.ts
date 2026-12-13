import { Component, Input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { IComparisonOverviewData } from "../../../../../../core/models/analytics.model";

@Component({
  selector: 'app-performance-comparison-overview',
  imports: [CommonModule],
  template: `
    <div class="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4 my-3 md:my-6">

        <!-- Growth Rate -->
        <div class="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-2.5 md:p-4 border border-green-200 min-w-0">
            <div class="flex items-center justify-between gap-1.5 mb-1.5 md:mb-2">
                <span class="text-[10px] md:text-xs font-semibold text-green-700 uppercase tracking-wide truncate">Growth Rate</span>
                <svg class="w-4 h-4 md:w-5 md:h-5 text-green-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clip-rule="evenodd"/>
                </svg>
            </div>
            <div class="tabular-nums" [ngClass]="growthRateClass()"> {{growthRateLabel()}}%</div>
            <p class="text-[11px] md:text-xs mt-1 leading-snug" [ngClass]="growthRateSubtextClass()">{{growthRateSubtext()}}</p> 
        </div>

        <!-- Monthly Trend -->
        <div class="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-2.5 md:p-4 border border-green-200 min-w-0">
            <div class="flex items-center justify-between gap-1.5 mb-1.5 md:mb-2">
                <span class="text-[10px] md:text-xs font-semibold text-green-700 uppercase tracking-wide truncate">Monthly Trend</span>
                <svg class="w-4 h-4 md:w-5 md:h-5 text-green-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/>
                </svg>
            </div>
            <div class="tabular-nums" [ngClass]="trendClass()"> {{trendArrows()}} {{monthlyTrend.growthPercentage.toFixed(0)}}%</div>
            <p class="text-[11px] md:text-xs text-green-600 mt-1 leading-snug">
                {{trendVerb()}} from {{monthNames[overViewData.monthlyTrend.previousMonth - 1]}} to {{monthNames[overViewData.monthlyTrend.currentMonth - 1]}}
            </p>
        </div>

        <!-- Ranking -->
        <div class="col-span-2 md:col-span-1 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-2.5 md:p-4 border border-green-200 min-w-0">
            <div class="flex items-center justify-between gap-1.5 mb-1.5 md:mb-2">
                <span class="text-[10px] md:text-xs font-semibold text-green-700 uppercase tracking-wide truncate">Ranking</span>
                <svg class="w-4 h-4 md:w-5 md:h-5 text-green-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
            </div>
            <div class="text-xl md:text-3xl font-bold text-green-700 tabular-nums">Top {{overViewData.providerRank}}%</div>
            <p class="text-[11px] md:text-xs text-green-600 mt-1">Among all providers</p>
        </div>

    </div>
    `
})
export class ProviderPerformanceComparisonOverviewComponent {
  monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  @Input() overViewData: IComparisonOverviewData = {
    growthRate: 0,
    monthlyTrend: {
      previousMonth: 0,
      currentMonth: 0,
      previousRevenue: 0,
      currentRevenue: 0,
      growthPercentage: 0,
    },
    providerRank: 0,
  }

  private get isGrowthNegative(): boolean {
    return this.overViewData.growthRate < 0;
  }

  get monthlyTrend() {
    return this.overViewData.monthlyTrend;
  }

  growthRateLabel(): string {
    return `${this.isGrowthNegative ? '−' : '+'}${Math.abs(this.overViewData.growthRate).toFixed(0)}`;
  }

  growthRateClass(): string {
    return this.isGrowthNegative
      ? 'text-xl md:text-3xl font-bold text-red-600'
      : 'text-xl md:text-3xl font-bold text-green-700';
  }

  growthRateSubtext(): string {
    return this.isGrowthNegative
      ? 'Below platform average'
      : 'Above platform average';
  }

  growthRateSubtextClass(): string {
    return this.isGrowthNegative ? 'text-xs text-red-500' : 'text-xs text-green-600';
  }

  trendClass(): string {
    return this.monthlyTrend.growthPercentage < 0
      ? 'text-xl md:text-3xl font-bold text-red-600'
      : 'text-xl md:text-3xl font-bold text-green-700';
  }

  trendArrows(): string {
    return this.monthlyTrend.growthPercentage < 0 ? '↘' : '↗';
  }

  trendVerb(): string {
    return this.monthlyTrend.growthPercentage < 0 ? 'Decrease' : 'Increase';
  }
}
