import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../../../../environments/env';
import { ToastNotificationService } from '../public/toastr.service';
import { inject } from '@angular/core';

export interface ISocketError {
  type: string;
  message: string;
  error: any;
  data?: any;
}

export abstract class BaseSocketService {
  private static _authToken: string | null = null;
  protected readonly _toastr = inject(ToastNotificationService);
  protected socket: Socket | null = null;
  protected readonly _socketUrl = SOCKET_URL;
  protected abstract namespace: string;

  protected setAuthToken(token?: string | null): void {
    BaseSocketService._authToken = token || null;
    if (this.socket) {
      this.socket.auth = token ? { token } : {};
    }
  }

  connect(): void {
    if (this.socket && this.socket.connected) {
      this.onConnect();
      return;
    }

    if (!this.socket) {
      this.socket = io(this._socketUrl + this.namespace, {
        withCredentials: true,
        transports: ['websocket'],
        forceNew: true,
        ...(BaseSocketService._authToken ? { auth: { token: BaseSocketService._authToken } } : {}),
      });

      this.socket.on('connect', () => {
        console.log('Connected to server with ID:', this.socket!.id);
        this.onConnect();
      });

      this.socket.on('disconnect', (reason: string) => {
        console.log('Disconnected from server:', reason);
        this.onDisconnect(reason);
      });

      // this.socket.onAny((event, ...args) => {
      //     console.log("📩 Event received:", event, args);
      // });
    }

    if (BaseSocketService._authToken) {
      this.socket.auth = { token: BaseSocketService._authToken };
    }

    this.socket.connect();

    this.socket?.off('error');
    this.socket?.on('error', (error) => {
      console.error('Received socket error:', error);
      this._toastr.error(error?.message || 'A socket connection error occurred');
    });

    this.socket?.off('exception');
    this.socket?.on('exception', (error: any) => {
      console.error('WS Exception:', error);
      const message = error?.message || error?.error?.message || 'An unexpected error occurred';
      this._toastr.error(message);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  protected abstract onConnect(): void;
  protected abstract onDisconnect(reason: string): void;

  emit<T>(event: string, data?: T): void {
    this.socket?.emit(event, data);
  }

  listen<T>(event: string, callback: (data: T) => void) {
    this.socket?.on(event, callback);
  }

  removeListener(event: string) {
    this.socket?.off(event);
  }

  isConnected(): boolean {
    return !!this.socket?.connected;
  }
}
