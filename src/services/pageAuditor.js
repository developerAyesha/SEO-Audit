/**
 * Page Auditor Service
 * Audits a specific page and extracts SEO metrics
 */

import { logger } from '../utils/index.js';
import { createPageAnalysis } from '../models/index.js';

export class PageAuditor {
  /**
   * @param {import('./dataForSeoClient.js').DataForSEOClient} client
   */
  constructor(client) {
    this.client = client;
  }

  /**
   * Detect page type based on URL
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
    
    try {
      const pathSegments = new URL(url).pathname.split('/').filter(s => s.length > 0);
      if (pathSegments.length <= 1) {
        return 'landing';
      }
    } catch {
      // Invalid URL, ignore
    }

    return 'other';
  }

  /**
   * Audit a specific page
   * @param {string} url - URL to audit
   * @param {string} keyword - Target keyword
   * @returns {Promise<import('../models/index.js').PageAnalysis>}
   */
  async auditPage(url, keyword) {
    logger.info(`\n🔎 Auditing page: ${url}`);

    const onPageData = await this.client.getOnPageAnalysis(url);

    if (!onPageData.tasks?.[0]?.result?.[0]?.items?.[0]) {
      throw new Error('No on-page data found');
    }

    const item = onPageData.tasks[0].result[0].items[0];
    const meta = item.meta || {};
    const content = meta.content || {};
    const htags = meta.htags || {};

    // Get title and meta description
    const title = meta.title || '';
    const metaDescription = meta.description || '';

    // Extract headings from htags - DataForSEO provides arrays directly
    const h1Tags = htags.h1 || [];
    const h2Tags = htags.h2 || [];
    const h3Tags = htags.h3 || [];

    // Get content metrics from meta.content
    const plainTextSize = content.plain_text_size || 0;
    const plainTextWordCount = content.plain_text_word_count || 0;

    const keywordLower = keyword.toLowerCase();

    // Check for keyword in H1 tags
    const keywordInH1 = h1Tags.some(h1 => 
      (typeof h1 === 'string' ? h1 : '').toLowerCase().includes(keywordLower)
    );

    // Check for keyword in H2 tags (useful info)
    const keywordInH2 = h2Tags.some(h2 => 
      (typeof h2 === 'string' ? h2 : '').toLowerCase().includes(keywordLower)
    );

    // Detect page type
    const pageType = this.detectPageType(url, title, '');

    // Check for noindex from checks or meta
    const checks = item.checks || {};
    const hasNoindex = !meta.follow;

    // Check canonical issues
    const canonical = meta.canonical || '';
    let hasCanonicalIssue = false;
    try {
      if (canonical && canonical !== url) {
        const canonicalUrl = new URL(canonical);
        const pageUrl = new URL(url);
        hasCanonicalIssue = canonicalUrl.pathname !== pageUrl.pathname;
      }
    } catch {
      // Invalid URL, ignore
    }

    const analysis = createPageAnalysis({
      contentLength: plainTextSize,
      keywordInTitle: title.toLowerCase().includes(keywordLower),
      keywordInH1: keywordInH1,
      h1Count: h1Tags.length,
      h2Count: h2Tags.length,
      h3Count: h3Tags.length,
      pageType,
      hasNoindex,
      hasCanonicalIssue,
      titleLength: meta.title_length || title.length,
      metaDescriptionLength: meta.description_length || metaDescription.length,
      hasMetaDescription: !checks.no_description && !!metaDescription,
      title,
      metaDescription,
      wordCount: plainTextWordCount,
    });

    logger.info('✅ Page audited:');
    logger.info(`  - Content: ${analysis.contentLength} chars / ${analysis.wordCount} words`);
    logger.info(`  - H1: ${h1Tags.length} tags ${h1Tags.length > 0 ? `("${h1Tags[0]?.substring(0, 50)}...")` : '(MISSING!)'}`);
    logger.info(`  - H2: ${h2Tags.length} tags`);
    logger.info(`  - H3: ${h3Tags.length} tags`);
    logger.info(`  - Keyword in title: ${analysis.keywordInTitle}`);
    logger.info(`  - Keyword in H1: ${analysis.keywordInH1}`);
    logger.info(`  - Keyword in H2: ${keywordInH2}`);
    logger.info(`  - Page type: ${analysis.pageType}`);

    return analysis;
  }
}

export default PageAuditor;
