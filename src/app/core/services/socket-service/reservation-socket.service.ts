import { inject, Injectable } from "@angular/core";
import { BaseSocketService } from "./base-socket.service";
import { BehaviorSubject, lastValueFrom, Observable, Subject } from "rxjs";
import { HttpClient, HttpContext } from "@angular/common/http";
import { authActions } from "../../../store/auth/auth.actions";
import { Store } from "@ngrx/store";
import { API_ENV } from "../../../../environments/env";
import { ISendReservation } from "../../models/reservation.model";
import { SKIP_AUTH_ERROR_HANDLING } from "../../interceptors/auth.interceptor";
import {
  isUnauthorizedSocketRefreshError,
  retryTransientSocketRefresh,
} from "../../utils/socket-refresh.utils";

@Injectable({ providedIn: 'root' })
export class ReservationSocketService extends BaseSocketService {
  private readonly _http = inject(HttpClient);
  private readonly _store = inject(Store);

  protected override namespace = '/reservation';

  private readonly NEW_RESERVATION = 'reservation:new'
  private readonly CHECK_RESERVATION = 'reservation:check';
  private readonly CREATE_RESERVATION = 'reservation:create';
  private readonly RELEASE_RESERVATION = 'reservation:release';
  private readonly IS_RESERVED = 'reservation:reserved';
  private readonly RESERVATION_ERROR = 'reservation:error';
  private readonly INFORM_RESERVATION = 'reservation:inform';
  private readonly JOIN_PROVIDER_ROOM = 'provider_room:join';
  private readonly LEAVE_PROVIDER_ROOM = 'provider_room:leave';
  private readonly reservationApi = API_ENV.reservation;
  private _refreshInProgress = false;

  private _initiatePaymentSource = new BehaviorSubject<boolean>(false);

  private _informReservationSource = new BehaviorSubject<{ from: string, to: string, date: string } | null>(null);
  informReservation$ = this._informReservationSource.asObservable();

  get canInitiatePayment(): boolean {
    return this._initiatePaymentSource.getValue();
  }

  set canInitiatePayment(value: boolean) {
    this._initiatePaymentSource.next(value);
  }

  private _reservationStatusSource = new Subject<boolean>();
  reservationStatus$ = this._reservationStatusSource.asObservable();

  constructor() {
    super();
  }

  protected override onConnect(): void {
    console.log('[ReservationSocketService] Connected');
    this._setupAuthErrorHandler();

    this._onIsReserved(() => {
      this._initiatePaymentSource.next(false);
      this._reservationStatusSource.next(false);
    });

    this._onNotReserved((slot: any) => {
      this._initiatePaymentSource.next(true);
      this._reservationStatusSource.next(true);
    });

    this._onInformReservation((slot: any) => this._informReservationSource.next(slot));

    this.listen(this.RESERVATION_ERROR, (err: any) => {
      console.error('[ReservationSocket] Error:', err);
      this._reservationStatusSource.next(false);
    });
  }

  protected override onDisconnect(reason: string): void {

  }

  private _setupAuthErrorHandler(): void {
    this.socket?.off('token:expired');
    this.socket?.on('token:expired', async () => {
      console.warn('[ReservationSocket] Server token:expired event received');
      await this._refreshTokensAndReconnect();
    });
  }

  private async _refreshTokensAndReconnect(): Promise<void> {
    if (this._refreshInProgress) return;
    this._refreshInProgress = true;

    try {
      const res = await retryTransientSocketRefresh(() => lastValueFrom(this._refreshAccessToken()));
      this.setAuthToken(res?.token);
      console.log('[ReservationSocket] Token refreshed successfully. Reconnecting socket...');
      this.socket?.connect();
    } catch (error) {
      console.error('[ReservationSocket] Token refresh failed:', error);
      this.socket?.disconnect();
      if (isUnauthorizedSocketRefreshError(error)) {
        this.setAuthToken(null);
        this._store.dispatch(authActions.logout({
          fromInterceptor: true,
          message: error.message,
        }));
      } else {
        this._toastr.warning('Reservations are temporarily unavailable. Your account is still signed in.');
      }
    } finally {
      this._refreshInProgress = false;
    }
  }

  private _onIsReserved(callback: () => void) {
    this.listen(this.IS_RESERVED, () => callback());
  }

  private _onNotReserved(callback: (slot: any) => void): void {
    this.listen(this.NEW_RESERVATION, (slot: any) => callback(slot));
  }

  private _onInformReservation(callback: (slot: any) => void) {
    this.listen(this.INFORM_RESERVATION, (slot: any) => callback(slot));
  }

      private _refreshAccessToken(): Observable<{ success: boolean; token?: string }> {
        return this._http.post<{ success: boolean; token?: string }>(`${this.reservationApi}/new_access_token`, {}, {
          withCredentials: true,
          context: new HttpContext().set(SKIP_AUTH_ERROR_HANDLING, true),
        });
      }

  createReservation(slot: ISendReservation) {
        this.emit<ISendReservation>(this.CREATE_RESERVATION, slot);
      }

  releaseReservation(slot: ISendReservation) {
        this.emit<ISendReservation>(this.RELEASE_RESERVATION, slot);
      }

  resetPaymentGate(): void {
        this._initiatePaymentSource.next(false);
      }

  checkReservationUpdates(slot: ISendReservation) {
        this.emit<ISendReservation>(this.CHECK_RESERVATION, slot);
      }

  onJoinProviderRoom(providerId: string) {
        this.emit<string>(this.JOIN_PROVIDER_ROOM, providerId);
      }

  onLeaveProviderRoom(providerId: string) {
        this.emit<string>(this.LEAVE_PROVIDER_ROOM, providerId)
      }

  stopListeningReservationUpdates(): void {
        this.removeListener(this.NEW_RESERVATION);
        this.removeListener(this.IS_RESERVED);
        this.removeListener(this.RESERVATION_ERROR);
      }
    }
