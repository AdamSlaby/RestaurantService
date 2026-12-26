import { LanguageCode } from '../../i18n/languages';

/** A meal type's name in each language, as the menu editor changes them; a language added later has none yet. */
export type TypeNames = Partial<Record<LanguageCode, string>>;

export interface Type {
	id: number;
	/** The name in the user's language. */
	name: string;
	names: TypeNames;
}
