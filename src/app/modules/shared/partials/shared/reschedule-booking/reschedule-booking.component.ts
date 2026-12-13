import { Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { map, tap, finalize, switchMap, EMPTY, take } from 'rxjs';
import { MeridiemPipe } from '../../../../../core/pipes/meridiem-time.pipe';
import { ProviderService } from '../../../../../core/services/provider.service';
import { ToastNotificationService } from '../../../../../core/services/public/toastr.service';
import { ISelectedSlot, ISlotUI } from '../../../../../core/models/availability.model';
import { getToday } from '../../../../../core/utils/date.util';
import { Store } from '@ngrx/store';
import { selectAuthUserId, selectAuthUserType } from '../../../../../store/auth/auth.selector';
import { IRescheduleData } from '../../../../../core/models/booking.model';

@Component({
    selector: 'app-reschedule-booking',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MeridiemPipe
    ],
    templateUrl: './reschedule-booking.component.html'
})
export class RescheduleBookingModalComponent implements OnInit {
    private readonly _providerService = inject(ProviderService);
    private readonly _toastr = inject(ToastNotificationService);
    private readonly _store = inject(Store);

    @Input() bookingId!: string;
    @Input() totalDurationInMinutes!: number;
    @Input() providerId: string | null = null;
    @Input() userRole?: 'provider' | 'customer';

    @Output() close = new EventEmitter<void>();
    @Output() submitReschedule = new EventEmitter<IRescheduleData>();

    readonly today = getToday();

    selectedDate: string = this.today;
    availableSlots: ISlotUI[] = [];
    selectedSlot: ISlotUI | null = null;
    loadingSlots = signal(false);
    role = signal<string>('provider');

    get theme() {
        const isCustomer = (this.userRole || this.role()) === 'customer';
        if (isCustomer) {
            return {
                headerBg: 'bg-gradient-to-r from-indigo-600 to-blue-600',
                primaryBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white focus-visible:ring-indigo-600',
                slotSelected: 'bg-indigo-600 text-white border-indigo-600 shadow-sm focus-visible:ring-indigo-600',
                slotHover: 'hover:border-indigo-300 hover:bg-indigo-50 focus-visible:ring-indigo-600',
                inputFocus: 'focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20',
                loadingText: 'text-indigo-600',
            };
        }
        return {
            headerBg: 'bg-gradient-to-r from-green-700 to-green-600',
            primaryBtn: 'bg-green-700 hover:bg-green-800 text-white focus-visible:ring-green-600',
            slotSelected: 'bg-green-700 text-white border-green-700 shadow-sm focus-visible:ring-green-600',
            slotHover: 'hover:border-green-300 hover:bg-green-50 focus-visible:ring-green-600',
            inputFocus: 'focus:border-green-600 focus:ring-2 focus:ring-green-600/20',
            loadingText: 'text-green-700',
        };
    }

    ngOnInit(): void {
        this._store.select(selectAuthUserType).pipe(take(1)).subscribe((type) => {
            if (type === 'customer' || type === 'provider') {
                this.role.set(type);
            }
        });
        this.getAvailableSlots();
    }

    getAvailableSlots() {
        if (!this.selectedDate) return;

        this._store.select(selectAuthUserId)
            .pipe(
                take(1),
                tap(() => {
                    this.loadingSlots.set(true);
                    this.selectedSlot = null;
                    this.availableSlots = [];
                }),
                switchMap((authProviderId) => {
                    const providerId = this.providerId || authProviderId;

                    if (!providerId) {
                        this._toastr.error('Something went wrong!');
                        console.error('Failed to get provider id for the reschedule modal.');
                        return EMPTY;
                    }

                    return this._providerService.fetchRescheduleSlots(
                        providerId,
                        this.selectedDate,
                        this.totalDurationInMinutes
                    );
                }),
                map((res) => Array.isArray(res) ? res : (res?.data || [])),
                tap((slots) => {
                    this.availableSlots = this._sortSlotsByStartTime(slots);
                }),
                finalize(() => this.loadingSlots.set(false))
            )
            .subscribe();
    }

    selectSlot(slot: ISlotUI) {
        if (slot.isAvailable) {
            this.selectedSlot = slot;
        }
    }

    onConfirm() {
        if (!this.selectedDate || !this.selectedSlot) {
            this._toastr.error('Please select a date and a time slot');
            return;
        }

        this.submitReschedule.emit({
            selectedSlot: {
                date: this.selectedDate,
                from: this.selectedSlot.from,
                to: this.selectedSlot.to,
            },
            bookingId: this.bookingId
        });
    }

    onClose() {
        this.close.emit();
    }

    private _sortSlotsByStartTime(slots: ISlotUI[]): ISlotUI[] {
        return [...slots].sort((a, b) => this._toMinutes(a.from) - this._toMinutes(b.from));
    }

    private _toMinutes(time: string): number {
        const [hours, minutes] = time.split(':').map(Number);
        return (hours * 60) + minutes;
    }
}
