export const normalizeStatus = (input: any): string[] | undefined => {
  if (!input) return undefined;
  if (Array.isArray(input)) return input.map((v) => v.toString());
  return [input.toString()];
};
