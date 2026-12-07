/**
 * Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9,
 * optionally written with +91 / 91 / 0 in front, spaces, dashes or brackets.
 */

/** Returns the 10-digit mobile number, or null if the input isn't one. */
export function normalizeIndianMobile(value: string): string | null {
  if (/[^\d\s+()-]/.test(value)) return null;
  let digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  if (/^(\d)\1{9}$/.test(digits)) return null; // e.g. 9999999999
  return digits;
}

/** Formats a valid number as "+91 98765 43210"; returns the input unchanged if invalid. */
export function formatIndianMobile(value: string) {
  const digits = normalizeIndianMobile(value);
  return digits ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : value.trim();
}

export function phoneError(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter your phone number so we can confirm on WhatsApp.';
  if (/[^\d\s+()-]/.test(trimmed)) return 'Use numbers only, e.g. 98765 43210.';
  if (/^\+/.test(trimmed) && !/^\+\s*91/.test(trimmed)) {
    return 'Please enter an Indian mobile number (+91).';
  }

  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (digits.length < 10) return `That's only ${digits.length} digit${digits.length === 1 ? '' : 's'}. Enter a 10-digit mobile number, e.g. 98765 43210.`;
  if (digits.length > 10) return 'That number is too long. Enter a 10-digit mobile number, e.g. 98765 43210.';
  if (!/^[6-9]/.test(digits)) return 'Mobile numbers start with 6, 7, 8 or 9. Please check the number.';
  if (/^(\d)\1{9}$/.test(digits)) return 'Please enter a real mobile number.';
  return undefined;
}
