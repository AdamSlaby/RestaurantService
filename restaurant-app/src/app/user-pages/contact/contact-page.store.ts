import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { MailInfo } from '../../model/mail-info';
import { RestaurantInfo } from '../../model/restaurant/restaurant-info';
import { MailService } from '../../service/mail.service';
import { RestaurantService } from '../../service/restaurant.service';
import { VisitorStore } from '../../store/visitor.store';
import { ErrorUtility } from '../../utility/error-utility';

interface ContactPageState {
	info: RestaurantInfo | null;
	sending: boolean;
	sent: boolean;
	/** The backend's messages by field, from the last message it rejected. */
	errors: Map<string, string>;
}

function withTimes(info: RestaurantInfo): RestaurantInfo {
	return {
		...info,
		openingHours: info.openingHours.map((hour) => ({
			...hour,
			fromHour: Temporal.PlainTime.from(hour.fromHour),
			toHour: Temporal.PlainTime.from(hour.toHour),
		})),
	};
}

/** The public contact page: the chosen restaurant's details and sending the visitor's message. */
export const ContactPageStore = signalStore(
	withState<ContactPageState>(() => ({ info: null, sending: false, sent: false, errors: new Map() })),
	withMethods((store) => {
		const restaurantService = inject(RestaurantService);
		const mailService = inject(MailService);
		const visitor = inject(VisitorStore);

		return {
			load: rxMethod<void>(
				pipe(
					switchMap(() =>
						restaurantService.getRestaurantInfo(visitor.restaurantId()).pipe(
							tap((info) => patchState(store, { info: withTimes(info) })),
							catchError(() => EMPTY),
						),
					),
				),
			),
			/** Sends the message; false, with the backend's reasons in `errors`, when it fails. */
			send(mail: MailInfo): Promise<boolean> {
				patchState(store, { errors: new Map<string, string>(), sending: true });

				return firstValueFrom(mailService.sendMail(mail)).then(
					() => {
						patchState(store, { sending: false, sent: true });

						return true;
					},
					(error: unknown) => {
						patchState(store, { errors: ErrorUtility.fieldErrors(error), sending: false, sent: false });

						return false;
					},
				);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store.load();
		},
	}),
);
