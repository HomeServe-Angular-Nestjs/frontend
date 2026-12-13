import { inject, Injectable } from "@angular/core";
import { HttpClient, HttpContext, HttpParams } from "@angular/common/http";
import { Store } from "@ngrx/store";
import { lastValueFrom, Observable, Subject } from "rxjs";
import { BaseSocketService, ISocketError } from "./base-socket.service";
import { IChat, IMessage, IMessagePage, IParticipant, IPresenceUpdate, ISendMessage } from "../../models/chat.model";
import { IResponse } from "../../../modules/shared/models/response.model";
import { API_ENV } from "../../../../environments/env";
import { chatActions } from "../../../store/chat/chat.action";
import { authActions } from "../../../store/auth/auth.actions";
import { SKIP_AUTH_ERROR_HANDLING } from "../../interceptors/auth.interceptor";
import {
    isUnauthorizedSocketRefreshError,
    retryTransientSocketRefresh,
} from "../../utils/socket-refresh.utils";

@Injectable({ providedIn: 'root' })
export class ChatSocketService extends BaseSocketService {
    private readonly _store = inject(Store);
    private readonly _presenceUpdates = new Subject<IPresenceUpdate>();

    private readonly _chatApi = API_ENV.chat;
    private readonly _messageApi = API_ENV.message;
    readonly presenceUpdates$ = this._presenceUpdates.asObservable();
    private _refreshInProgress = false;

    protected override namespace: string = '/chat';

    constructor(private readonly _http: HttpClient) {
        super();
    }

    protected override onConnect(): void {
        console.log('[ChatSocket] Connected');

        this._setupAuthErrorHandler();

        this.onNewMessage((message: IMessage) => {
            this._store.dispatch(chatActions.addMessage({ message }));
            this._store.dispatch(chatActions.updateChatLastMessage({
                chatId: message.chatId,
                lastMessage: message.content,
                lastSeenAt: message.createdAt,
            }));
        });

        this.removeListener('presence:status');
        this.removeListener('presence:update');
        this.listen<IPresenceUpdate>('presence:status', (status) => this._presenceUpdates.next(status));
        this.listen<IPresenceUpdate>('presence:update', (status) => this._presenceUpdates.next(status));
    }

    protected override onDisconnect(reason: string): void {
        console.log('[ChatSocket] Disconnected:', reason);
        this.removeListener('newMessage');
        this.removeListener('presence:status');
        this.removeListener('presence:update');
    }

    private async _refreshTokensAndReconnect(): Promise<void> {
        if (this._refreshInProgress) return;
        this._refreshInProgress = true;

        try {
            const res = await retryTransientSocketRefresh(() => lastValueFrom(this._refreshAccessToken()));
            this.setAuthToken(res?.token);
            console.log('[ChatSocket] Token refreshed successfully. Reconnecting socket...');
            this.socket?.connect();
        } catch (error) {
            console.error('[ChatSocket] Token refresh failed:', error);
            this.socket?.disconnect();
            if (isUnauthorizedSocketRefreshError(error)) {
                this.setAuthToken(null);
                this._store.dispatch(authActions.logout({
                    fromInterceptor: true,
                    message: error.message,
                }));
            } else {
                this._toastr.warning('Chat is temporarily unavailable. Your account is still signed in.');
            }
        } finally {
            this._refreshInProgress = false;
        }
    }

    private _setupAuthErrorHandler(): void {
        this.socket?.off('token:expired');
        this.socket?.on('token:expired', async () => {
            console.warn('[ChatSocket] Server token:expired event received');
            await this._refreshTokensAndReconnect();
        });
    }

    sendMessage(msgContent: ISendMessage): void {
        console.log(msgContent)
        this.emit<ISendMessage>('sendMessage', msgContent);
    }

    // !TODO - make this private
    onNewMessage(callback: (msg: IMessage) => void): void {
        this.removeListener('newMessage');
        this.listen<IMessage>('newMessage', (msg: IMessage) => {
            callback(msg);
        });
    }

    markMessagesRead(chatId: string): void {
        this.emit('markMessagesRead', { chatId });
    }

    checkPresence(receiverId: string, receiverType: 'customer' | 'provider'): void {
        this.emit('presence:check', { receiverId, receiverType });
    }

            private _refreshAccessToken(): Observable<{ success: boolean; token?: string }> {
                return this._http.post<{ success: boolean; token?: string }>(`${this._chatApi}/new_access_token`, {}, {
                    withCredentials: true,
                    context: new HttpContext().set(SKIP_AUTH_ERROR_HANDLING, true),
                });
            }

    // ------------------------------------------------------------------------------------------------------------------------------
    // **************************************************[API For Chats]************************************************************
    // ------------------------------------------------------------------------------------------------------------------------------

    fetchAllChats(): Observable<IResponse<IChat[]>> {
                return this._http.get<IResponse<IChat[]>>(`${this._chatApi}/all`);
            }

    fetchChat(participant: IParticipant): Observable<IResponse<IChat>> {
                const params = new HttpParams()
                    .set('id', participant.id)
                    .set('type', participant.type);

                return this._http.get<IResponse<IChat>>(`${this._chatApi}/one`, { params });
            }

    // ------------------------------------------------------------------------------------------------------------------------------
    // **************************************************[API For Messages]*******************************************************
    // ------------------------------------------------------------------------------------------------------------------------------

    fetchAllMessages(chatId: string, receiverId: string, beforeMessageId?: string, limit?: number): Observable<IResponse<IMessagePage>> {
                let params = new HttpParams()
                    .set('chatId', chatId)
                    .set('receiverId', receiverId);

                if (beforeMessageId) {
                    params = params.set('beforeMessageId', beforeMessageId);
                }

                if (limit) {
                    params = params.set('limit', limit);
                }

                return this._http.get<IResponse<IMessagePage>>(`${this._messageApi}`, { params });
            }
        }
