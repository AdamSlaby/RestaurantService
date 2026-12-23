export class HtmlUtility {
	public static scrollIntoView(id: string): void {
		const element = document.getElementById(id);

		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	}
}
