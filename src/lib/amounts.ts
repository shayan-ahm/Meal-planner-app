// Amounts written in recipe steps ("2 tbsp", "1 to 2 cups", "½ can"). Kept apart so scripts can use it too.
export const NUM = '(?:\\d+(?:\\.\\d+)?(?: ?[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛])';
export const UNIT = '(?:tbsp|tsp|cups?|ml|g|kg|oz|lb|cans?|cloves?)';
export const AMOUNT = new RegExp(`(${NUM})(?: ?(?:to|-) ?(${NUM}))? (${UNIT})\\b(?! of a\\b)`, 'g');

/**
 * Things counted by the piece, written for 2 servings: "[4]" patties, "[1 lime|limes]".
 * `say` gets the number for these servings and, when there are words, the one and the many.
 */
export const pieces = (step: string, servings: number, say: (n: number, one?: string, many?: string) => string) =>
  step.replace(/\[(\d+(?:\.\d+)?)(?: ([^|\]]*)\|([^\]]*))?\]/g, (_, n, one, many) => say((+n * servings) / 2, one, many));

/** A step with its amounts swapped for {0}, {1}…, the way translations are written. */
export function stepTemplate(step: string): string {
  let k = 0;
  return (step.match(/\([^)]*\)|[^(]+/g) || []).map((part) => part.replace(AMOUNT, () => `{${k++}}`)).join('');
}
