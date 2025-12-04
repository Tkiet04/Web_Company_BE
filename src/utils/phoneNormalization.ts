export function normalizePhone(phone: string): string | undefined {
  if (
    !/^[\+]?[0-9]{0,3}\W?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/im.test(
      phone
    )
  ) {
    return undefined;
  }

  let cleaned = phone
    .trim()
    .replace(/[\s\-().]/g, "")
    .replace(/^\+?/, "+");
  if (!/^\+[0-9]{8,20}$/.test(cleaned)) {
    return undefined;
  }

  return cleaned;
}
