// Turns a Kenyan number typed as 07..., 01..., 7..., 254... or +254... into
// E.164 (+2547XXXXXXXX). Other countries must be typed with a leading +.
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "");
  if (!digits) return null;

  let e164: string;
  if (digits.startsWith("+")) e164 = digits;
  else if (digits.startsWith("254")) e164 = `+${digits}`;
  else if (digits.startsWith("0")) e164 = `+254${digits.slice(1)}`;
  else if (/^[17]\d{8}$/.test(digits)) e164 = `+254${digits}`;
  else return null;

  return /^\+\d{9,15}$/.test(e164) ? e164 : null;
}
