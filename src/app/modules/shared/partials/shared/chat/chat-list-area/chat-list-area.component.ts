import { CommonModule } from "@angular/common";
import { Component, inject, OnDestroy, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Store } from "@ngrx/store";
import { selectAllChats, selectIsFetchingAllChats, selectSelectedChatId } from "../../../../../../store/chat/chat.selector";
import { selectAuthUserType } from "../../../../../../store/auth/auth.selector";
import { chatActions } from "../../../../../../store/chat/chat.action";
import { BehaviorSubject, combineLatest, filter, map, Observable, Subject, take, takeUntil } from "rxjs";
import { IChat } from "../../../../../../core/models/chat.model";
import { ChatSocketService } from "../../../../../../core/services/socket-service/chat.service";

@Component({
    selector: 'app-chat-list-area',
    templateUrl: './chat-list-area.component.html',
    imports: [CommonModule, FormsModule]
})
export class ChatListComponent implements OnInit, OnDestroy {
    private readonly _store = inject(Store);
    private readonly _chatSocketService = inject(ChatSocketService);

    private _destroy$ = new Subject<void>();
    private _searchTerm$ = new BehaviorSubject<string>('');
    private _filterMode$ = new BehaviorSubject<'all' | 'unread'>('all');

    searchTerm = '';
    filterMode: 'all' | 'unread' = 'all';
    role = signal<string>('provider');

    chats$!: Observable<IChat[]>;
    totalChatsCount$!: Observable<number>;
    isFetchingChats$!: Observable<boolean>;
    selectedChatId$!: Observable<string | null>;

    get theme() {
        if (this.role() === 'customer') {
            return {
                countPill: 'bg-indigo-50 text-indigo-700',
                unreadBadge: 'bg-indigo-600',
                inputFocus: 'focus:border-indigo-500 focus:ring-indigo-500/20',
                activeRow: 'bg-indigo-50/50',
            };
        }
        return {
            countPill: 'bg-green-50 text-green-700',
            unreadBadge: 'bg-green-700',
            inputFocus: 'focus:border-green-600 focus:ring-green-600/20',
            activeRow: 'bg-green-50/50',
        };
    }

    ngOnInit(): void {
        this._store.select(selectAuthUserType).pipe(take(1)).subscribe((type) => {
            if (type === 'customer' || type === 'provider') {
                this.role.set(type);
            }
        });

        this.isFetchingChats$ = this._store.select(selectIsFetchingAllChats);
        this.selectedChatId$ = this._store.select(selectSelectedChatId);

        const allChats$ = this._store.select(selectAllChats).pipe(filter((chat) => !!chat));
        this.totalChatsCount$ = allChats$.pipe(
            map(chats => chats.length),
            takeUntil(this._destroy$)
        );

        this.chats$ = combineLatest([
            allChats$,
            this._searchTerm$,
            this._filterMode$,
        ]).pipe(
            map(([chats, term, mode]) => {
                let filtered = chats;
                if (mode === 'unread') {
                    filtered = filtered.filter(c => c.unreadMessages > 0);
                }
                if (term.trim()) {
                    const q = term.trim().toLowerCase();
                    filtered = filtered.filter(c => c.receiver.name.toLowerCase().includes(q));
                }
                return filtered;
            }),
            takeUntil(this._destroy$)
        );
    }

    setFilterMode(mode: 'all' | 'unread'): void {
        if (this.filterMode === mode) return;
        this.filterMode = mode;
        this._filterMode$.next(mode);
    }

    ngOnDestroy(): void {
        this._destroy$.next();
        this._destroy$.complete();
    }

    onSearchChange(value: string) {
        this.searchTerm = value;
        this._searchTerm$.next(value);
    }

    getLastSeenAt(date: Date): string {
        const now = new Date();
        const myDate = new Date(date);

        const diffMs = now.getTime() - myDate.getTime();
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

        const isSameDay =
            now.getFullYear() === myDate.getFullYear() &&
            now.getMonth() === myDate.getMonth() &&
            now.getDate() === myDate.getDate();

        if (!isSameDay) {
            return myDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }

        if (diffHours >= 1) {
            return myDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        } else if (diffMinutes >= 1) {
            return `${diffMinutes}m ago`;
        } else {
            return 'Just now';
        }
    }

    viewMessages(chatId: string) {
        this._store.dispatch(chatActions.selectChat({ chatId }));
        this._chatSocketService.markMessagesRead(chatId);
    }

    imageHandler(url?: string): string {
        return url ? url : 'assets/images/profile_placeholder.jpg';
    }

    onImgError(event: Event) {
        const target = event.target as HTMLImageElement;
        target.src = 'assets/images/profile_placeholder.jpg';
    }
}
