/** A calculated price in whole grosze: `18.1 * 3` gives 54.300000000000004, which the backend refuses. */
export function wholeGrosze(price: number): number {
	return Math.round(price * 100) / 100;
}
