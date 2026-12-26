/** A meal type with a dish on the menu, as the public pages show it: a section of the menu and a tab of the order page. */
export interface DishSection {
	typeId: number;
	/** The section's id on the menu page, which the header's links lead to. */
	anchor: string;
	image: string;
	name: string;
}
