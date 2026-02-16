/**
 * Cache Utility
 * Simple file-based cache and Redis cache support
 */

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import logger from './logger.js';
import { config } from '../config/index.js';

/**
 * Simple File-based Cache
 * Use this when Redis is not available
 */
export class FileCache {
  constructor(cacheDir = 'cache') {
    this.cacheDir = cacheDir;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
      this.initialized = true;
    } catch (error) {
      logger.error(`Failed to create cache directory: ${error.message}`);
    }
  }

  /**
   * Generate hash for cache key
   * @param {string} key
   * @returns {string}
   */
  getKeyHash(key) {
    return crypto.createHash('md5').update(key).digest('hex');
  }

  /**
   * Get cached value
   * @param {string} key
   * @param {number} maxAgeHours
   * @returns {Promise<any|null>}
   */
  async get(key, maxAgeHours = 24) {
    await this.init();
    
    const keyHash = this.getKeyHash(key);
    const cacheFile = path.join(this.cacheDir, `${keyHash}.json`);

    try {
      const content = await fs.readFile(cacheFile, 'utf-8');
      const data = JSON.parse(content);

      // Check expiration
      const cachedAt = new Date(data.cachedAt);
      const maxAge = maxAgeHours * 60 * 60 * 1000;
      
      if (Date.now() - cachedAt.getTime() > maxAge) {
        logger.debug(`Cache expired for key: ${key}`);
        return null;
      }

      logger.debug(`Cache hit for key: ${key}`);
      return data.value;
    } catch (error) {
      if (error.code !== 'ENOENT') {
        logger.error(`Cache read error: ${error.message}`);
      }
      return null;
    }
  }

  /**
   * Set cached value
   * @param {string} key
   * @param {any} value
   * @returns {Promise<void>}
   */
  async set(key, value) {
    await this.init();
    
    const keyHash = this.getKeyHash(key);
    const cacheFile = path.join(this.cacheDir, `${keyHash}.json`);

    const data = {
      cachedAt: new Date().toISOString(),
      key,
      value,
    };

    try {
      await fs.writeFile(cacheFile, JSON.stringify(data, null, 2));
      logger.debug(`Cache set for key: ${key}`);
    } catch (error) {
      logger.error(`Cache write error: ${error.message}`);
    }
  }

  /**
   * Delete cached value
   * @param {string} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    const keyHash = this.getKeyHash(key);
    const cacheFile = path.join(this.cacheDir, `${keyHash}.json`);

    try {
      await fs.unlink(cacheFile);
      logger.debug(`Cache deleted for key: ${key}`);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        logger.error(`Cache delete error: ${error.message}`);
      }
    }
  }

  /**
   * Clear expired cache entries
   * @param {number} maxAgeHours
   * @returns {Promise<number>} Number of cleared entries
   */
  async clearExpired(maxAgeHours = 24) {
    await this.init();
    
    let cleared = 0;
    const maxAge = maxAgeHours * 60 * 60 * 1000;

    try {
      const files = await fs.readdir(this.cacheDir);
      
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        
        const cacheFile = path.join(this.cacheDir, file);
        
        try {
          const content = await fs.readFile(cacheFile, 'utf-8');
          const data = JSON.parse(content);
          const cachedAt = new Date(data.cachedAt);
          
          if (Date.now() - cachedAt.getTime() > maxAge) {
            await fs.unlink(cacheFile);
            cleared++;
          }
        } catch (error) {
          // Remove corrupted cache files
          await fs.unlink(cacheFile);
          cleared++;
        }
      }
      
      logger.info(`Cleared ${cleared} expired cache entries`);
    } catch (error) {
      logger.error(`Clear expired error: ${error.message}`);
    }

    return cleared;
  }
}

/**
 * Redis Cache (for production)
 */
export class RedisCache {
  constructor(redisUrl) {
    this.redisUrl = redisUrl;
    this.client = null;
    this.connected = false;
  }

  async connect() {
    if (this.connected) return;
    
    try {
      const Redis = (await import('ioredis')).default;
      this.client = new Redis(this.redisUrl);
      
      this.client.on('error', (error) => {
        logger.error(`Redis error: ${error.message}`);
      });
      
      this.client.on('connect', () => {
        logger.info('Redis connected');
        this.connected = true;
      });
    } catch (error) {
      logger.error(`Redis connection failed: ${error.message}`);
    }
  }

  /**
   * Get cached value
   * @param {string} key
   * @returns {Promise<any|null>}
   */
  async get(key) {
    if (!this.connected) await this.connect();
    
    try {
      const data = await this.client.get(key);
      if (data) {
        logger.debug(`Redis cache hit for key: ${key}`);
        return JSON.parse(data);
      }
      return null;
    } catch (error) {
      logger.error(`Redis get error: ${error.message}`);
      return null;
    }
  }

  /**
   * Set cached value with TTL
   * @param {string} key
   * @param {any} value
   * @param {number} ttlHours
   * @returns {Promise<void>}
   */
  async set(key, value, ttlHours = 24) {
    if (!this.connected) await this.connect();
    
    try {
      const ttlSeconds = ttlHours * 60 * 60;
      await this.client.setex(key, ttlSeconds, JSON.stringify(value));
      logger.debug(`Redis cache set for key: ${key}`);
    } catch (error) {
      logger.error(`Redis set error: ${error.message}`);
    }
  }

  /**
   * Delete cached value
   * @param {string} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    if (!this.connected) await this.connect();
    
    try {
      await this.client.del(key);
      logger.debug(`Redis cache deleted for key: ${key}`);
    } catch (error) {
      logger.error(`Redis delete error: ${error.message}`);
    }
  }
}

/**
 * Get appropriate cache instance based on configuration
 * @returns {FileCache|RedisCache}
 */
export function getCache() {
  if (config.cache.enabled && config.cache.redisUrl && config.server.env === 'production') {
    return new RedisCache(config.cache.redisUrl);
  }
  return new FileCache();
}

export default getCache;
