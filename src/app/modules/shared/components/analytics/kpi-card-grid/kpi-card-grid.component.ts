import { Component } from '@angular/core';

@Component({
    selector: 'app-kpi-card-grid',
    standalone: true,
    template: `
        <div class="grid grid-cols-2 gap-2.5 sm:gap-4 lg:gap-6 xl:grid-cols-4">
            <ng-content></ng-content>
        </div>
    `,
})
export class KpiCardGridComponent { }