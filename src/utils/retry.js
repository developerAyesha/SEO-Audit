/**
 * Retry Utility
 * Automatic retry with exponential backoff
 */

import logger from './logger.js';

/**
 * Sleep for specified milliseconds
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @param {number} options.maxRetries - Maximum number of retries (default: 3)
 * @param {number} options.delay - Initial delay in ms (default: 1000)
 * @param {number} options.backoff - Backoff multiplier (default: 2)
 * @param {Function} options.shouldRetry - Function to determine if error is retryable
 * @returns {Promise<any>}
 */
export async function retry(fn, options = {}) {
  const {
    maxRetries = 3,
    delay = 1000,
    backoff = 2,
    shouldRetry = () => true,
  } = options;

  let lastError;
  let currentDelay = delay;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxRetries - 1 || !shouldRetry(error)) {
        logger.error(`Max retries reached or non-retryable error: ${error.message}`);
        throw error;
      }

      logger.warn(
        `Attempt ${attempt + 1}/${maxRetries} failed: ${error.message}. ` +
        `Retrying in ${currentDelay}ms...`
      );

      await sleep(currentDelay);
      currentDelay *= backoff;
    }
  }

  throw lastError;
}

/**
 * Check if an HTTP error is retryable
 * @param {Error} error
 * @returns {boolean}
 */
export function isRetryableError(error) {
  // Network errors
  if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
    return true;
  }

  // HTTP status codes that are retryable
  const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
  if (error.response && retryableStatusCodes.includes(error.response.status)) {
    return true;
  }

  return false;
}

/**
 * Decorator for adding retry logic to a method
 * @param {Object} options - Retry options
 * @returns {Function}
 */
export function withRetry(options = {}) {
  return function(target, propertyKey, descriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = async function(...args) {
      return retry(() => originalMethod.apply(this, args), options);
    };
    
    return descriptor;
  };
}

/**
 * Create a retry wrapper for a function
 * @param {Function} fn
 * @param {Object} options
 * @returns {Function}
 */
export function createRetryWrapper(fn, options = {}) {
  return async (...args) => {
    return retry(() => fn(...args), {
      ...options,
      shouldRetry: isRetryableError,
    });
  };
}

export default retry;
