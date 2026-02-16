/**
 * Application Configuration
 * Centralized settings management
 */

import dotenv from 'dotenv';
dotenv.config();

export const config = {
  // DataForSEO API
  dataForSeo: {
    login: process.env.DATAFORSEO_LOGIN,
    password: process.env.DATAFORSEO_PASSWORD,
    baseUrl: 'https://api.dataforseo.com/v3',
  },

  // Server
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
  },

  // Cache Settings
  cache: {
    enabled: process.env.CACHE_ENABLED === 'true',
    serpHours: parseInt(process.env.CACHE_SERP_HOURS || '24', 10),
    redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  // Rate Limiting
  rateLimit: {
    maxConcurrentRequests: parseInt(process.env.MAX_CONCURRENT_REQUESTS || '10', 10),
    requestsPerMinute: parseInt(process.env.REQUESTS_PER_MINUTE || '60', 10),
  },

  // Scoring Weights
  scoring: {
    serpSimilarity: 0.45,
    contentQuality: 0.35,
    onPageHealth: 0.20,
  },

  // Location Codes for DataForSEO
  locationCodes: {
    // Belgium
    belgium: 2056,
    brussels: 2057,
    flanders: 2058,
    wallonia: 2059,
    
    // France
    france: 2250,
    paris: 1006094,
    lyon: 1006643,
    marseille: 1006544,
    
    // Other Countries
    switzerland: 2756,
    luxembourg: 2442,
    canada_quebec: 9012,
    
    // Netherlands
    netherlands: 2528,
    amsterdam: 1010543,
    
    // UK
    uk: 2826,
    london: 1006886,
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

/**
 * Validate required configuration
 */
export function validateConfig() {
  const errors = [];

  if (!config.dataForSeo.login) {
    errors.push('DATAFORSEO_LOGIN is required');
  }
  if (!config.dataForSeo.password) {
    errors.push('DATAFORSEO_PASSWORD is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n${errors.join('\n')}`);
  }

  return true;
}

export default config;
