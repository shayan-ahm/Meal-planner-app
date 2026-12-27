// Amounts written in recipe steps ("2 tbsp", "1 to 2 cups", "½ can"). Kept apart so scripts can use it too.
export const NUM = '(?:\\d+(?:\\.\\d+)?(?: ?[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛])';
export const UNIT = '(?:tbsp|tsp|cups?|ml|g|kg|oz|lb|cans?|cloves?)';
export const AMOUNT = new RegExp(`(${NUM})(?: ?(?:to|-) ?(${NUM}))? (${UNIT})\\b(?! of a\\b)`, 'g');

/** A step with its amounts swapped for {0}, {1}…, the way translations are written. */
export function stepTemplate(step: string): string {
  let k = 0;
  return (step.match(/\([^)]*\)|[^(]+/g) || []).map((part) => part.replace(AMOUNT, () => `{${k++}}`)).join('');
}
