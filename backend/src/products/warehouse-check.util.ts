/** برچسب دارد/ندارد برای لنگه و چهارچوب (کنترل انبار). */
export function warehouseCheckParts(input: {
  hasLenge?: boolean | null;
  hasChaharChoub?: boolean | null;
}): string[] {
  return [
    `لنگه: ${input.hasLenge ? 'دارد' : 'ندارد'}`,
    `چهارچوب: ${input.hasChaharChoub ? 'دارد' : 'ندارد'}`,
  ];
}