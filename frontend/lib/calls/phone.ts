/** "+91 98765-43210" -> "+919876543210", or null if it isn't a full international number. */
export function phoneNumber(typed: string): string | null {
  const n = typed.replace(/[\s().-]/g, "").replace(/^00/, "+");
  return /^\+[1-9]\d{7,14}$/.test(n) ? n : null;
}
