/**
 * Input validation and normalization for Cache Memory Simulator.
 * Handles:
 *  - Empty inputs
 *  - Negative or zero cache sizes
 *  - Non-integer cache sizes
 *  - Invalid numbers in reference string
 *  - Duplicate spaces / comma-separated values
 *  - Very large inputs (cacheSize > 50 or reference length > 500)
 */

const MAX_CACHE_SIZE = 50;
const MAX_REFERENCE_LENGTH = 500;
const MAX_PAGE_VALUE = 999999;

function validateSimulationInput(body = {}) {
  const errors = [];
  const { cacheSize, referenceString } = body;

  // Validate cacheSize
  if (cacheSize === undefined || cacheSize === null || String(cacheSize).trim() === '') {
    errors.push('Cache size is required.');
  }
  const parsedCacheSize = Number(cacheSize);
  if (
    errors.length === 0 &&
    (!Number.isFinite(parsedCacheSize) || !Number.isInteger(parsedCacheSize))
  ) {
    errors.push('Cache size must be a valid integer.');
  } else if (errors.length === 0 && parsedCacheSize <= 0) {
    errors.push('Cache size must be a positive integer greater than 0.');
  } else if (errors.length === 0 && parsedCacheSize > MAX_CACHE_SIZE) {
    errors.push(`Cache size is too large (maximum allowed is ${MAX_CACHE_SIZE}).`);
  }

  // Validate referenceString
  if (
    referenceString === undefined ||
    referenceString === null ||
    typeof referenceString !== 'string' ||
    referenceString.trim().length === 0
  ) {
    errors.push('Page reference string is required and cannot be empty.');
  }

  let pages = [];
  let normalizedReferenceString = '';

  if (typeof referenceString === 'string' && referenceString.trim().length > 0) {
    // Normalize duplicate spaces, tabs, and commas into single space
    const cleaned = referenceString
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const tokens = cleaned.split(' ');

    if (tokens.length > MAX_REFERENCE_LENGTH) {
      errors.push(
        `Reference string is too long (${tokens.length} pages). Maximum allowed is ${MAX_REFERENCE_LENGTH} pages.`
      );
    } else {
      for (let i = 0; i < tokens.length; i += 1) {
        const token = tokens[i];
        if (!/^-?\d+$/.test(token)) {
          errors.push(`Invalid page number "${token}" at position ${i + 1}. Only integers are allowed.`);
          break;
        }
        const num = Number(token);
        if (num < 0) {
          errors.push(`Negative page number "${token}" at position ${i + 1} is not allowed.`);
          break;
        }
        if (num > MAX_PAGE_VALUE) {
          errors.push(`Page number "${token}" exceeds maximum allowed value (${MAX_PAGE_VALUE}).`);
          break;
        }
        pages.push(num);
      }
      normalizedReferenceString = pages.join(' ');
    }
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      errors,
    };
  }

  return {
    isValid: true,
    errors: [],
    cacheSize: parsedCacheSize,
    pages,
    normalizedReferenceString,
  };
}

module.exports = {
  validateSimulationInput,
  MAX_CACHE_SIZE,
  MAX_REFERENCE_LENGTH,
};
