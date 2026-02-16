/**
 * API Routes
 * Express REST API endpoints for SEO Competitive Analyzer
 */

import express from 'express';
import { z } from 'zod';
import { config } from '../config/index.js';
import { logger } from '../utils/index.js';
import {
  DataForSEOClient,
  SERPAnalyzer,
  PageAuditor,
  SEOScoreCalculator,
} from '../services/index.js';
import { AnalysisRequestSchema } from '../models/index.js';

const router = express.Router();

// Initialize services
const client = new DataForSEOClient();
const serpAnalyzer = new SERPAnalyzer(client);
const pageAuditor = new PageAuditor(client);
const scoreCalculator = new SEOScoreCalculator();

/**
 * Request validation middleware
 */
function validateRequest(schema) {
  return (req, res, next) => {
    try {
      req.validatedBody = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation Error',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }
      next(error);
    }
  };
}

/**
 * Health check endpoint
 * GET /api/health
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Test API connection
 * GET /api/test-connection
 */
router.get('/test-connection', async (req, res, next) => {
  try {
    const isConnected = await client.testConnection();
    res.json({
      connected: isConnected,
      message: isConnected 
        ? 'DataForSEO API connection successful' 
        : 'DataForSEO API connection failed',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Full competitive analysis
 * POST /api/analyze
 * 
 * Body:
 * {
 *   "url": "https://example.com/page",
 *   "keyword": "target keyword",
 *   "location": "belgium",  // optional, default: "belgium"
 *   "language": "fr"        // optional, default: "fr"
 * }
 */
router.post('/analyze', validateRequest(AnalysisRequestSchema), async (req, res, next) => {
  try {
    const { url, keyword, location, language } = req.validatedBody;

    // Get location code
    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    logger.info(`Starting analysis for ${url} - keyword: "${keyword}"`);

    // 1. Build SERP benchmark
    const benchmark = await serpAnalyzer.buildSerpBenchmark(
      keyword,
      locationCode,
      language
    );

    // 2. Audit the page
    const pageAnalysis = await pageAuditor.auditPage(url, keyword);

    // 3. Calculate score
    const results = scoreCalculator.calculateScore(pageAnalysis, benchmark);

    // 4. Build response
    const response = {
      ...results,
      benchmarkStats: {
        medianContentLength: benchmark.medianContentLength,
        avgContentLength: Math.round(benchmark.avgContentLength),
        keywordInTitleRatio: Math.round(benchmark.keywordInTitleRatio * 100),
        keywordInH1Ratio: Math.round(benchmark.keywordInH1Ratio * 100),
        medianH2Count: benchmark.medianH2Count,
        dominantPageType: benchmark.dominantPageType,
        top10Urls: benchmark.urls,
      },
      pageAnalysis: {
        contentLength: pageAnalysis.contentLength,
        wordCount: pageAnalysis.wordCount,
        keywordInTitle: pageAnalysis.keywordInTitle,
        keywordInH1: pageAnalysis.keywordInH1,
        h1Count: pageAnalysis.h1Count,
        h2Count: pageAnalysis.h2Count,
        h3Count: pageAnalysis.h3Count,
        pageType: pageAnalysis.pageType,
        titleLength: pageAnalysis.titleLength,
        hasMetaDescription: pageAnalysis.hasMetaDescription,
        hasNoindex: pageAnalysis.hasNoindex,
      },
    };

    logger.info(`Analysis completed - Score: ${results.finalScore}`);

    res.json(response);
  } catch (error) {
    next(error);
  }
});

/**
 * Get SERP Top 10 only (faster, less expensive)
 * GET /api/serp/:keyword
 * 
 * Query params:
 * - location: string (default: "belgium")
 * - language: string (default: "fr")
 */
router.get('/serp/:keyword', async (req, res, next) => {
  try {
    const { keyword } = req.params;
    const location = req.query.location || 'belgium';
    const language = req.query.language || 'fr';

    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    const serpData = await client.getSerpResults(keyword, locationCode, language);

    const items = serpData.tasks[0].result[0].items || [];
    const organic = items
      .filter(item => item.type === 'organic')
      .slice(0, 10);

    const results = organic.map((item, index) => ({
      position: index + 1,
      url: item.url,
      title: item.title,
      domain: item.domain,
      description: item.description || '',
    }));

    res.json({
      keyword,
      location,
      language,
      resultsCount: results.length,
      results,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Audit a single page without SERP comparison
 * POST /api/audit
 * 
 * Body:
 * {
 *   "url": "https://example.com/page",
 *   "keyword": "target keyword"
 * }
 */
router.post('/audit', async (req, res, next) => {
  try {
    const { url, keyword } = req.body;

    if (!url || !keyword) {
      return res.status(400).json({
        error: 'Missing required fields: url and keyword',
      });
    }

    const pageAnalysis = await pageAuditor.auditPage(url, keyword);

    res.json({
      url,
      keyword,
      analysis: pageAnalysis,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Build SERP benchmark only
 * POST /api/benchmark
 * 
 * Body:
 * {
 *   "keyword": "target keyword",
 *   "location": "belgium",  // optional
 *   "language": "fr"        // optional
 * }
 */
router.post('/benchmark', async (req, res, next) => {
  try {
    const { keyword, location = 'belgium', language = 'fr' } = req.body;

    if (!keyword) {
      return res.status(400).json({
        error: 'Missing required field: keyword',
      });
    }

    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    const benchmark = await serpAnalyzer.buildSerpBenchmark(
      keyword,
      locationCode,
      language
    );

    res.json({
      keyword,
      location,
      language,
      benchmark: {
        medianContentLength: benchmark.medianContentLength,
        avgContentLength: Math.round(benchmark.avgContentLength),
        keywordInTitleRatio: Math.round(benchmark.keywordInTitleRatio * 100),
        keywordInH1Ratio: Math.round(benchmark.keywordInH1Ratio * 100),
        medianH2Count: benchmark.medianH2Count,
        medianH3Count: benchmark.medianH3Count,
        avgHeadingCount: Math.round(benchmark.avgHeadingCount),
        dominantPageType: benchmark.dominantPageType,
        analyzedUrls: benchmark.urls,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Batch analyze multiple keywords for the same URL
 * POST /api/analyze/batch
 * 
 * Body:
 * {
 *   "url": "https://example.com/page",
 *   "keywords": ["keyword1", "keyword2", "keyword3"],
 *   "location": "belgium",
 *   "language": "fr"
 * }
 */
router.post('/analyze/batch', async (req, res, next) => {
  try {
    const { url, keywords, location = 'belgium', language = 'fr' } = req.body;

    if (!url || !keywords || !Array.isArray(keywords)) {
      return res.status(400).json({
        error: 'Missing required fields: url and keywords (array)',
      });
    }

    if (keywords.length > 10) {
      return res.status(400).json({
        error: 'Maximum 10 keywords per batch request',
      });
    }

    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;
    const results = {};

    for (const keyword of keywords) {
      try {
        logger.info(`Batch analysis: "${keyword}"`);
        
        const benchmark = await serpAnalyzer.buildSerpBenchmark(
          keyword,
          locationCode,
          language
        );
        
        const pageAnalysis = await pageAuditor.auditPage(url, keyword);
        const score = scoreCalculator.calculateScore(pageAnalysis, benchmark);
        
        results[keyword] = {
          finalScore: score.finalScore,
          serpSimilarity: score.serpSimilarity,
          contentQuality: score.contentQuality,
          onPageHealth: score.onPageHealth,
          recommendations: score.recommendations,
        };
      } catch (error) {
        results[keyword] = {
          error: error.message,
        };
      }
    }

    // Find best keyword
    const validResults = Object.entries(results)
      .filter(([_, result]) => !result.error)
      .sort((a, b) => b[1].finalScore - a[1].finalScore);

    res.json({
      url,
      location,
      language,
      results,
      summary: {
        totalKeywords: keywords.length,
        analyzedSuccessfully: validResults.length,
        bestKeyword: validResults[0]?.[0] || null,
        bestScore: validResults[0]?.[1].finalScore || null,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get available locations
 * GET /api/locations
 */
router.get('/locations', (req, res) => {
  res.json({
    locations: Object.entries(config.locationCodes).map(([name, code]) => ({
      name,
      code,
    })),
  });
});

/**
 * Debug endpoint - Get raw On-Page API response
 * POST /api/debug/onpage
 * 
 * Body:
 * {
 *   "url": "https://example.com/page"
 * }
 */
router.post('/debug/onpage', async (req, res, next) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        error: 'Missing required field: url',
      });
    }

    logger.info(`Debug: Fetching raw On-Page data for ${url}`);
    
    const onPageData = await client.getOnPageAnalysis(url);
    
    // Return the raw API response
    res.json({
      url,
      rawResponse: onPageData,
      // Also extract key paths for easier debugging
      extracted: {
        hasItems: !!onPageData.tasks?.[0]?.result?.[0]?.items,
        itemCount: onPageData.tasks?.[0]?.result?.[0]?.items?.length || 0,
        firstItemKeys: onPageData.tasks?.[0]?.result?.[0]?.items?.[0] 
          ? Object.keys(onPageData.tasks[0].result[0].items[0])
          : [],
        meta: onPageData.tasks?.[0]?.result?.[0]?.items?.[0]?.meta || null,
        pageMetrics: onPageData.tasks?.[0]?.result?.[0]?.items?.[0]?.page_metrics || null,
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Debug endpoint - Get raw SERP API response
 * GET /api/debug/serp/:keyword
 */
router.get('/debug/serp/:keyword', async (req, res, next) => {
  try {
    const { keyword } = req.params;
    const location = req.query.location || 'belgium';
    const language = req.query.language || 'fr';

    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    logger.info(`Debug: Fetching raw SERP data for "${keyword}"`);
    
    const serpData = await client.getSerpResults(keyword, locationCode, language);
    
    res.json({
      keyword,
      location,
      locationCode,
      rawResponse: serpData,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Error handling middleware
 */
router.use((error, req, res, next) => {
  logger.error(`API Error: ${error.message}`, { stack: error.stack });

  // DataForSEO specific errors
  if (error.message.includes('DataForSEO Error')) {
    return res.status(502).json({
      error: 'External API Error',
      message: error.message,
    });
  }

  // Authentication errors
  if (error.message.includes('40001')) {
    return res.status(401).json({
      error: 'Authentication Error',
      message: 'Invalid DataForSEO credentials',
    });
  }

  // Credit errors
  if (error.message.includes('40101')) {
    return res.status(402).json({
      error: 'Insufficient Credits',
      message: 'DataForSEO account has insufficient credits',
    });
  }

  // Generic error
  res.status(500).json({
    error: 'Internal Server Error',
    message: config.server.env === 'development' 
      ? error.message 
      : 'An unexpected error occurred',
  });
});

export default router;
