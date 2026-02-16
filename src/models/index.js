/**
 * Data Models for SEO Competitive Analyzer
 */

import { z } from 'zod';

/**
 * SERP Benchmark - Statistics from Top 10 SERP results
 */
export const SERPBenchmarkSchema = z.object({
  medianContentLength: z.number(),
  avgContentLength: z.number(),
  keywordInTitleRatio: z.number().min(0).max(1),
  keywordInH1Ratio: z.number().min(0).max(1),
  medianH2Count: z.number(),
  medianH3Count: z.number(),
  avgHeadingCount: z.number(),
  dominantPageType: z.string(),
  urls: z.array(z.string()),
});

/**
 * @typedef {z.infer<typeof SERPBenchmarkSchema>} SERPBenchmark
 */

/**
 * Page Analysis - Analysis of an audited page
 */
export const PageAnalysisSchema = z.object({
  contentLength: z.number(),
  keywordInTitle: z.boolean(),
  keywordInH1: z.boolean(),
  h1Count: z.number(),
  h2Count: z.number(),
  h3Count: z.number(),
  pageType: z.string(),
  hasNoindex: z.boolean(),
  hasCanonicalIssue: z.boolean(),
  titleLength: z.number(),
  metaDescriptionLength: z.number(),
  hasMetaDescription: z.boolean(),
  title: z.string().optional(),
  metaDescription: z.string().optional(),
  wordCount: z.number().optional(),
});

/**
 * @typedef {z.infer<typeof PageAnalysisSchema>} PageAnalysis
 */

/**
 * SEO Score Result
 */
export const SEOScoreResultSchema = z.object({
  finalScore: z.number().min(0).max(100),
  serpSimilarity: z.number().min(0).max(100),
  contentQuality: z.number().min(0).max(100),
  onPageHealth: z.number().min(0).max(100),
  recommendations: z.array(z.string()),
});

/**
 * @typedef {z.infer<typeof SEOScoreResultSchema>} SEOScoreResult
 */

/**
 * Analysis Request
 */
export const AnalysisRequestSchema = z.object({
  url: z.string().url(),
  keyword: z.string().min(1),
  location: z.string().default('belgium'),
  language: z.string().default('fr'),
});

/**
 * @typedef {z.infer<typeof AnalysisRequestSchema>} AnalysisRequest
 */

/**
 * Complete Analysis Response
 */
export const AnalysisResponseSchema = z.object({
  finalScore: z.number(),
  serpSimilarity: z.number(),
  contentQuality: z.number(),
  onPageHealth: z.number(),
  recommendations: z.array(z.string()),
  benchmarkStats: z.object({
    medianContentLength: z.number(),
    avgContentLength: z.number(),
    keywordInTitleRatio: z.number(),
    keywordInH1Ratio: z.number(),
    dominantPageType: z.string(),
    top10Urls: z.array(z.string()),
  }),
  pageAnalysis: PageAnalysisSchema.optional(),
});

/**
 * @typedef {z.infer<typeof AnalysisResponseSchema>} AnalysisResponse
 */

/**
 * SERP Result Item
 */
export const SERPResultItemSchema = z.object({
  position: z.number(),
  url: z.string(),
  title: z.string(),
  domain: z.string(),
  description: z.string().optional(),
});

/**
 * @typedef {z.infer<typeof SERPResultItemSchema>} SERPResultItem
 */

/**
 * Create a new SERP Benchmark object
 * @param {Partial<SERPBenchmark>} data
 * @returns {SERPBenchmark}
 */
export function createSERPBenchmark(data) {
  return {
    medianContentLength: data.medianContentLength || 0,
    avgContentLength: data.avgContentLength || 0,
    keywordInTitleRatio: data.keywordInTitleRatio || 0,
    keywordInH1Ratio: data.keywordInH1Ratio || 0,
    medianH2Count: data.medianH2Count || 0,
    medianH3Count: data.medianH3Count || 0,
    avgHeadingCount: data.avgHeadingCount || 0,
    dominantPageType: data.dominantPageType || 'other',
    urls: data.urls || [],
  };
}

/**
 * Create a new Page Analysis object
 * @param {Partial<PageAnalysis>} data
 * @returns {PageAnalysis}
 */
export function createPageAnalysis(data) {
  return {
    contentLength: data.contentLength || 0,
    keywordInTitle: data.keywordInTitle || false,
    keywordInH1: data.keywordInH1 || false,
    h1Count: data.h1Count || 0,
    h2Count: data.h2Count || 0,
    h3Count: data.h3Count || 0,
    pageType: data.pageType || 'other',
    hasNoindex: data.hasNoindex || false,
    hasCanonicalIssue: data.hasCanonicalIssue || false,
    titleLength: data.titleLength || 0,
    metaDescriptionLength: data.metaDescriptionLength || 0,
    hasMetaDescription: data.hasMetaDescription || false,
    title: data.title,
    metaDescription: data.metaDescription,
    wordCount: data.wordCount,
  };
}
