import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function personIdValidator(): ValidatorFn {
	return (control: AbstractControl): ValidationErrors | null => {
		if (!control.value) {
			return { invalidPersonId: true };
		}

		const wages: number[] = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];
		const pesel = control.value;

		if (!/^\d{11}$/.test(pesel)) {
			return { invalidPersonId: true };
		}

		let sum = 0;

		for (let i = 0; i < wages.length; i++) {
			sum += Number.parseInt(pesel[i]) * wages[i];
		}

		sum %= 10;

		const isInvalid = Number.parseInt(pesel[10]) !== (10 - sum) % 10;

		return isInvalid ? { invalidPersonId: true } : null;
	};
}
