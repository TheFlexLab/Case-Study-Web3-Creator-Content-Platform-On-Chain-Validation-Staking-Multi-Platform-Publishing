/**
 * Email validation and normalization utilities
 */

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates if an email address is properly formatted
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") {
    return false;
  }

  const trimmed = email.trim();

  // Check length constraints
  if (trimmed.length === 0 || trimmed.length > 254) {
    return false;
  }

  // Check format
  return EMAIL_REGEX.test(trimmed);
}

/**
 * Normalizes an email address by trimming whitespace and converting to lowercase
 */
export function normalizeEmail(email: string): string {
  if (!email || typeof email !== "string") {
    throw new Error("Invalid email input");
  }

  return email.trim().toLowerCase();
}

/**
 * Comprehensive email validation with detailed error messages
 */
export function validateEmail(email: string): {
  isValid: boolean;
  error?: string;
} {
  if (!email) {
    return { isValid: false, error: "Email is required" };
  }

  if (typeof email !== "string") {
    return { isValid: false, error: "Email must be a string" };
  }

  const trimmed = email.trim();

  if (trimmed.length === 0) {
    return { isValid: false, error: "Email cannot be empty" };
  }

  if (trimmed.length > 254) {
    return {
      isValid: false,
      error: "Email address is too long (max 254 characters)",
    };
  }

  if (!EMAIL_REGEX.test(trimmed)) {
    return { isValid: false, error: "Please enter a valid email address" };
  }

  return { isValid: true };
}
