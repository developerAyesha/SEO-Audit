/**
 * SERP Analyzer Service
 * Analyzes SERP results and creates benchmark from Top 10
 */

import { config } from '../config/index.js';
import { logger, getCache } from '../utils/index.js';
import { createSERPBenchmark } from '../models/index.js';

export class SERPAnalyzer {
  /**
   * @param {import('./dataForSeoClient.js').DataForSEOClient} client
   */
  constructor(client) {
    this.client = client;
    this.cache = getCache();
  }

  /**
   * Analyze HTML content and extract SEO metrics
   * @param {string} htmlContent
   * @param {string} keyword
   * @returns {Object}
   */
  analyzeContent(htmlContent, keyword) {
    // Clean content - remove scripts and styles
    let textContent = htmlContent
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<[^>]+>/g, '');

    // Extract headings
    const h1Matches = htmlContent.match(/<h1[^>]*>(.*?)<\/h1>/gis) || [];
    const h2Matches = htmlContent.match(/<h2[^>]*>(.*?)<\/h2>/gis) || [];
    const h3Matches = htmlContent.match(/<h3[^>]*>(.*?)<\/h3>/gis) || [];

    // Clean heading text
    const cleanTag = (tag) => tag.replace(/<[^>]+>/g, '').trim();
    const h1Texts = h1Matches.map(cleanTag);
    const h2Texts = h2Matches.map(cleanTag);
    const h3Texts = h3Matches.map(cleanTag);

    // Extract title
    const titleMatch = htmlContent.match(/<title[^>]*>(.*?)<\/title>/is);
    const title = titleMatch ? titleMatch[1].trim() : '';

    const keywordLower = keyword.toLowerCase();

    return {
      contentLength: textContent.trim().length,
      wordCount: textContent.trim().split(/\s+/).filter(w => w.length > 0).length,
      keywordInTitle: title.toLowerCase().includes(keywordLower),
      keywordInH1: h1Texts.some(h1 => h1.toLowerCase().includes(keywordLower)),
      h1Count: h1Matches.length,
      h2Count: h2Matches.length,
      h3Count: h3Matches.length,
      title,
      h1Texts,
      h2Texts,
      h3Texts,
    };
  }

  /**
   * Detect page type based on URL and content
   * @param {string} url
   * @param {string} title
   * @param {string} content
   * @returns {string}
   */
  detectPageType(url, title = '', content = '') {
    const urlLower = url.toLowerCase();

    if (/\/(blog|article|post|news|actualite)\//i.test(urlLower)) {
      return 'blog';
    }
    if (/\/(category|categories|categorie|collection)\//i.test(urlLower)) {
      return 'category';
    }
    if (/\/(product|produit|item|p)\//i.test(urlLower)) {
      return 'product';
    }
    if (/\/(service|services)\//i.test(urlLower)) {
      return 'service';
    }
    
    // Check URL depth - shallow URLs are often landing pages
    const pathSegments = new URL(url).pathname.split('/').filter(s => s.length > 0);
    if (pathSegments.length <= 1) {
      return 'landing';
    }

    return 'other';
  }

  /**
   * Calculate median of an array
   * @param {number[]} arr
   * @returns {number}
   */
  median(arr) {
    if (arr.length === 0) return 0;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 
      ? sorted[mid] 
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Calculate mean of an array
   * @param {number[]} arr
   * @returns {number}
   */
  mean(arr) {
    if (arr.length === 0) return 0;
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
  }

  /**
   * Build SERP benchmark from Top 10 results
   * @param {string} keyword
   * @param {number} locationCode
   * @param {string} languageCode
   * @returns {Promise<import('../models/index.js').SERPBenchmark>}
   */
  async buildSerpBenchmark(keyword, locationCode = 2056, languageCode = 'fr') {
    // Check cache first
    const cacheKey = `serp:${keyword}:${locationCode}:${languageCode}`;
    
    if (config.cache.enabled) {
      const cached = await this.cache.get(cacheKey, config.cache.serpHours);
      if (cached) {
        logger.info(`Using cached SERP benchmark for: "${keyword}"`);
        return cached;
      }
    }

    logger.info(`🔍 Fetching SERP results for: "${keyword}" (location: ${locationCode})`);

    // 1. Get SERP results
    const serpData = await this.client.getSerpResults(keyword, locationCode, languageCode);

    if (!serpData.tasks?.[0]?.result?.[0]?.items) {
      throw new Error('No SERP results found');
    }

    const items = serpData.tasks[0].result[0].items;
    const organicResults = items
      .filter(item => item.type === 'organic')
      .slice(0, 10);

    logger.info(`✅ Found ${organicResults.length} organic results`);

    // 2. Analyze each URL in Top 10
    const analyses = [];
    const urls = [];

    for (let i = 0; i < organicResults.length; i++) {
      const result = organicResults[i];
      const url = result.url;
      
      if (!url) continue;

      logger.info(`  📄 Analyzing #${i + 1}: ${url.substring(0, 60)}...`);

      try {
        const onPageData = await this.client.getOnPageAnalysis(url);

        if (onPageData.tasks?.[0]?.result?.[0]?.items?.[0]) {
          const item = onPageData.tasks[0].result[0].items[0];
          const meta = item.meta || {};
          const content = meta.content || {};
          const htags = meta.htags || {};
          
          // Extract data from the correct paths
          const title = meta.title || '';
          const h1Tags = htags.h1 || [];
          const h2Tags = htags.h2 || [];
          const h3Tags = htags.h3 || [];
          
          // Get content metrics from meta.content
          const plainTextSize = content.plain_text_size || 0;
          const wordCount = content.plain_text_word_count || 0;
          
          const keywordLower = keyword.toLowerCase();
          
          const analysis = {
            contentLength: plainTextSize,
            wordCount: wordCount,
            keywordInTitle: title.toLowerCase().includes(keywordLower),
            keywordInH1: h1Tags.some(h1 => h1.toLowerCase().includes(keywordLower)),
            h1Count: h1Tags.length,
            h2Count: h2Tags.length,
            h3Count: h3Tags.length,
            title: title,
            pageType: this.detectPageType(url, title, ''),
          };
          
          analyses.push(analysis);
          urls.push(url);
          logger.info(`    ✓ ${wordCount} words, ${h1Tags.length} H1, ${h2Tags.length} H2`);
        }
      } catch (error) {
        logger.warn(`  ⚠️ Error analyzing ${url}: ${error.message}`);
        continue;
      }
    }

    if (analyses.length === 0) {
      throw new Error('No pages could be analyzed');
    }

    // 3. Calculate statistics
    const contentLengths = analyses.map(a => a.contentLength);
    const h2Counts = analyses.map(a => a.h2Count);
    const h3Counts = analyses.map(a => a.h3Count);
    const headingCounts = analyses.map(a => a.h2Count + a.h3Count);

    const keywordInTitleCount = analyses.filter(a => a.keywordInTitle).length;
    const keywordInH1Count = analyses.filter(a => a.keywordInH1).length;

    const pageTypes = analyses.map(a => a.pageType);
    const dominantType = this.findMostFrequent(pageTypes);

    const benchmark = createSERPBenchmark({
      medianContentLength: Math.round(this.median(contentLengths)),
      avgContentLength: this.mean(contentLengths),
      keywordInTitleRatio: keywordInTitleCount / analyses.length,
      keywordInH1Ratio: keywordInH1Count / analyses.length,
      medianH2Count: Math.round(this.median(h2Counts)),
      medianH3Count: Math.round(this.median(h3Counts)),
      avgHeadingCount: this.mean(headingCounts),
      dominantPageType: dominantType,
      urls,
    });

    logger.info('\n📊 SERP Benchmark created:');
    logger.info(`  - Median content: ${benchmark.medianContentLength} chars`);
    logger.info(`  - Keyword in title: ${(benchmark.keywordInTitleRatio * 100).toFixed(0)}%`);
    logger.info(`  - Keyword in H1: ${(benchmark.keywordInH1Ratio * 100).toFixed(0)}%`);
    logger.info(`  - Dominant page type: ${benchmark.dominantPageType}`);

    // Cache the result
    if (config.cache.enabled) {
      await this.cache.set(cacheKey, benchmark);
    }

    return benchmark;
  }

  /**
   * Find most frequent item in array
   * @param {string[]} arr
   * @returns {string}
   */
  findMostFrequent(arr) {
    const counts = {};
    arr.forEach(item => {
      counts[item] = (counts[item] || 0) + 1;
    });
    
    let maxCount = 0;
    let maxItem = 'other';
    
    for (const [item, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        maxItem = item;
      }
    }
    
    return maxItem;
  }
}

export default SERPAnalyzer;
