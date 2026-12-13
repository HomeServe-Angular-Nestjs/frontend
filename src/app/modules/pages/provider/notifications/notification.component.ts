import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationSocketService } from '../../../../core/services/socket-service/notification.service';
import { SharedDataService } from '../../../../core/services/public/shared-data.service';
import { INotification } from '../../../../core/models/notification.model';
import { NotificationType, NotificationTemplateId } from '../../../../core/enums/enums';
import { ToastNotificationService } from '../../../../core/services/public/toastr.service';
import { finalize, Subject, takeUntil } from 'rxjs';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { isNotificationLoading, selectAllNotifications, selectHasMoreNotifications } from '../../../../store/notification/notification.selector';
import { notificationAction } from '../../../../store/notification/notification.action';

@Component({
    selector: 'app-provider-notification',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './notification.component.html',
})
export class ProviderNotificationComponent implements OnInit, OnDestroy {
    private readonly _notificationService = inject(NotificationSocketService);
    private readonly _sharedService = inject(SharedDataService);
    private readonly _toastr = inject(ToastNotificationService);
    private readonly _router = inject(Router);
    private readonly _store = inject(Store);
    private _destroy$ = new Subject<void>();

    notifications = signal<INotification[]>([]);
    hasMore = signal(false);
    activeFilter = signal<NotificationType | 'all' | 'unread'>('all');

    readonly NotificationType = NotificationType;
    readonly loading$ = this._store.select(isNotificationLoading)
        .pipe(takeUntil(this._destroy$));

    ngOnInit(): void {
        this._sharedService.setProviderHeader('Notifications');
        this._fetchNotifications();
    }

    get filteredNotifications() {
        const filter = this.activeFilter();
        const all = this.notifications();
        if (filter === 'all') return all;
        if (filter === 'unread') return all.filter(n => !n.isRead);
        return all.filter(n => n.type === filter);
    }

    setFilter(filter: NotificationType | 'all' | 'unread'): void {
        this.activeFilter.set(filter);
    }

    markAsRead(notificationId: string): void {
        this._store.dispatch(notificationAction.markAsRead({ notificationId }));
    }

    markAllAsRead(): void {
        if (this.notifications().every(n => n.isRead)) return;
        this._store.dispatch(notificationAction.markAllAsRead());
    }

    loadMore(): void {
        this._store.dispatch(notificationAction.fetchNextNotifications());
    }

    deleteNotification(id: string): void {
        this._store.dispatch(notificationAction.removeNotification({ id }));
    }

    clearAll(): void {
        if (this.notifications().length === 0) return;

        if (confirm('Are you sure you want to clear all notifications?')) {
            this._store.dispatch(notificationAction.clearAllNotification())
        }
    }

    getUnreadCount(type?: NotificationType): number {
        return this.notifications().filter(n => !n.isRead && (!type || n.type === type)).length;
    }

    handleNotificationClick(notification: INotification): void {
        if (!notification.isRead) {
            this.markAsRead(notification.id);
        }

        const bookingId = notification.metadata?.['bookingId'] ?? notification.entityId;

        if (notification.templateId === NotificationTemplateId.SUBSCRIPTION_SUCCESS) {
            this._router.navigate(['/provider/subscriptions']);
        }

        if ([
            NotificationTemplateId.ORDER_SUCCESS,
            NotificationTemplateId.BOOKING_CANCELLED,
            NotificationTemplateId.BOOKING_STATUS_UPDATED,
            NotificationTemplateId.BOOKING_COMPLETED,
            NotificationTemplateId.BOOKING_RESCHEDULED,
        ].includes(notification.templateId as NotificationTemplateId) && bookingId) {
            this._router.navigate(['/provider/bookings', bookingId]);
        }
    }

    trackById(index: number, notification: INotification): string {
        return notification.id;
    }

    private _fetchNotifications(): void {
        this._store.select(selectAllNotifications)
            .pipe(takeUntil(this._destroy$))
            .subscribe((notifications) => {
                this.notifications.set(notifications);
            });

        this._store.select(selectHasMoreNotifications)
            .pipe(takeUntil(this._destroy$))
            .subscribe((hasMore) => {
                this.hasMore.set(hasMore);
            });
    }

    ngOnDestroy(): void {
        this._destroy$.next();
        this._destroy$.complete();
    }
}
