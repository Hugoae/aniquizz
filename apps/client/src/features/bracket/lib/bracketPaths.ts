/** Player pages. The HTTP API stays under `/library/brackets`. */
export const BRACKET_SETUP_PATH = '/play/bracket';

export const bracketPlayPath = (id: string): string => `${BRACKET_SETUP_PATH}/${id}`;
