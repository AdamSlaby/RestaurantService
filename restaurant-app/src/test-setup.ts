import { restoreBody } from './testing/body';
import { restoreWindowWidth } from './testing/window-width';

afterEach(() => {
	restoreWindowWidth();
	restoreBody();
});
