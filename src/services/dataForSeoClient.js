/**
 * DataForSEO API Client
 * Handles all interactions with DataForSEO API
 */

import axios from 'axios';
import { config } from '../config/index.js';
import { logger, retry, isRetryableError } from '../utils/index.js';

export class DataForSEOClient {
  /**
   * Create DataForSEO client
   * @param {string} login - API login (email)
   * @param {string} password - API password (API key)
   */
  constructor(login = config.dataForSeo.login, password = config.dataForSeo.password) {
    this.baseUrl = config.dataForSeo.baseUrl;
    this.auth = Buffer.from(`${login}:${password}`).toString('base64');
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Authorization': `Basic ${this.auth}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000, // 60 seconds timeout
    });

    // Request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error(`API Request Error: ${error.message}`);
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        if (error.response) {
          logger.error(
            `API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`
          );
        } else {
          logger.error(`API Error: ${error.message}`);
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Make API request with retry logic
   * @param {string} endpoint
   * @param {any} payload
   * @returns {Promise<any>}
   */
  async request(endpoint, payload) {
    return retry(
      async () => {
        const response = await this.client.post(endpoint, payload);
        
        // Check for DataForSEO specific errors
        if (response.data.tasks?.[0]?.status_code !== 20000) {
          const statusCode = response.data.tasks?.[0]?.status_code;
          const statusMessage = response.data.tasks?.[0]?.status_message;
          throw new Error(`DataForSEO Error ${statusCode}: ${statusMessage}`);
        }
        
        return response.data;
      },
      {
        maxRetries: 3,
        delay: 2000,
        shouldRetry: isRetryableError,
      }
    );
  }

  /**
   * Get SERP results for a keyword
   * @param {string} keyword - Target keyword
   * @param {number} locationCode - Location code (e.g., 2056 for Belgium)
   * @param {string} languageCode - Language code (e.g., 'fr')
   * @param {Object} options - Additional options
   * @returns {Promise<any>}
   */
  async getSerpResults(keyword, locationCode, languageCode = 'fr', options = {}) {
    const endpoint = '/serp/google/organic/live/advanced';
    
    const payload = [{
      keyword,
      location_code: locationCode,
      language_code: languageCode,
      device: options.device || 'desktop',
      os: options.os || 'windows',
      depth: options.depth || 10,
    }];

    logger.info(`Fetching SERP results for: "${keyword}" (location: ${locationCode})`);
    
    const response = await this.request(endpoint, payload);
    
    return response;
  }

  /**
   * Analyze a single page (On-Page Instant)
   * @param {string} url - URL to analyze
   * @param {Object} options - Additional options
   * @returns {Promise<any>}
   */
  async getOnPageAnalysis(url, options = {}) {
    const endpoint = '/on_page/instant_pages';
    
    const payload = [{
      url,
      enable_javascript: options.enableJavascript !== false,
      custom_js: options.customJs || null,
    }];

    logger.info(`Analyzing page: ${url}`);
    
    const response = await this.request(endpoint, payload);
    
    return response;
  }

  /**
   * Test API connection
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    try {
      const response = await this.getSerpResults('test', 2056, 'fr', { depth: 1 });
      
      if (response.tasks?.[0]?.status_code === 20000) {
        logger.info('✅ API connection successful');
        return true;
      }
      
      logger.error('❌ API connection failed');
      return false;
    } catch (error) {
      logger.error(`❌ API connection error: ${error.message}`);
      return false;
    }
  }
}

export default DataForSEOClient;
