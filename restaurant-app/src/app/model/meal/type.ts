/** A meal type's name in each language, as the menu editor changes them. */
export interface TypeNames {
	namePl: string;
	nameEn: string;
}

export interface Type extends TypeNames {
	id: number;
	/** The name in the user's language. */
	name: string;
}
