import { BoundFunctions, queries } from '@testing-library/dom';

/** Testing Library's queries bound to one part of the page, as `within(element)` returns them. */
export type Queries = BoundFunctions<typeof queries>;
