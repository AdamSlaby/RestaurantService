import { LANGUAGE_TEXTS } from '../../testing/language-texts';
import { LANGUAGES } from './languages';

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

const polish = textsOf(LANGUAGE_TEXTS.pl);

describe('Language files', () => {
	LANGUAGES.forEach((language) => {
		it(`gives ${language} exactly the keys Polish has`, () => {
			const keys = [...textsOf(LANGUAGE_TEXTS[language]).keys()].sort();

			expect(keys).toEqual([...polish.keys()].sort());
		});

		it(`gives every ${language} key a text with the parameters of its Polish text`, () => {
			const texts = textsOf(LANGUAGE_TEXTS[language]);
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
