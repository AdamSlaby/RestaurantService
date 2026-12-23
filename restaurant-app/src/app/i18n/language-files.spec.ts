import englishTexts from '../../assets/i18n/en.json';
import polishTexts from '../../assets/i18n/pl.json';
import { Language, LANGUAGES } from './language.service';

const FILES: Record<Language, unknown> = { pl: polishTexts, en: englishTexts };

/** Every text of a language file by its key, `feature.component.element`. */
function textsOf(file: unknown, prefix = ''): Map<string, unknown> {
	const texts = new Map<string, unknown>();

	if (file && typeof file === 'object') {
		Object.entries(file).forEach(([key, value]: [string, unknown]) => {
			if (value && typeof value === 'object') {
				textsOf(value, `${prefix}${key}.`).forEach((text, path) => texts.set(path, text));
			} else {
				texts.set(prefix + key, value);
			}
		});
	}

	return texts;
}

function parametersOf(text: unknown): string[] {
	return typeof text === 'string' ? [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]).sort() : [];
}

const polish = textsOf(polishTexts);

describe('Language files', () => {
	LANGUAGES.forEach((language) => {
		it(`gives ${language} exactly the keys Polish has`, () => {
			const keys = [...textsOf(FILES[language]).keys()].sort();

			expect(keys).toEqual([...polish.keys()].sort());
		});

		it(`gives every ${language} key a text with the parameters of its Polish text`, () => {
			const texts = textsOf(FILES[language]);
			const wrong = [...polish].filter(([key, text]) => {
				const own = texts.get(key);

				return (
					typeof own !== 'string' ||
					own.trim() === '' ||
					parametersOf(own).join() !== parametersOf(text).join()
				);
			});

			expect(wrong.map(([key]) => key)).toEqual([]);
		});
	});
});
