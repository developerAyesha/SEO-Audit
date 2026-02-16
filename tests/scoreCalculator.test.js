/**
 * Tests for SEO Score Calculator
 */

import { describe, test, expect } from '@jest/globals';
import { SEOScoreCalculator } from '../src/services/scoreCalculator.js';
import { createPageAnalysis, createSERPBenchmark } from '../src/models/index.js';

describe('SEOScoreCalculator', () => {
  const calculator = new SEOScoreCalculator();

  describe('calculateScore', () => {
    test('should return perfect score for optimized page', () => {
      const benchmark = createSERPBenchmark({
        medianContentLength: 5000,
        avgContentLength: 5200,
        keywordInTitleRatio: 0.8,
        keywordInH1Ratio: 0.7,
        medianH2Count: 5,
        medianH3Count: 3,
        avgHeadingCount: 8,
        dominantPageType: 'service',
        urls: [],
      });

      const page = createPageAnalysis({
        contentLength: 5500,
        keywordInTitle: true,
        keywordInH1: true,
        h1Count: 1,
        h2Count: 6,
        h3Count: 4,
        pageType: 'service',
        hasNoindex: false,
        hasCanonicalIssue: false,
        titleLength: 55,
        metaDescriptionLength: 150,
        hasMetaDescription: true,
      });

      const result = calculator.calculateScore(page, benchmark);

      expect(result.finalScore).toBeGreaterThanOrEqual(90);
      expect(result.serpSimilarity).toBe(100);
      expect(result.contentQuality).toBe(100);
      expect(result.onPageHealth).toBe(100);
    });

    test('should penalize short content', () => {
      const benchmark = createSERPBenchmark({
        medianContentLength: 5000,
        avgContentLength: 5200,
        keywordInTitleRatio: 0.5,
        keywordInH1Ratio: 0.5,
        avgHeadingCount: 5,
        dominantPageType: 'blog',
        urls: [],
      });

      const page = createPageAnalysis({
        contentLength: 2000, // Only 40% of median
        keywordInTitle: true,
        keywordInH1: true,
        h1Count: 1,
        h2Count: 3,
        h3Count: 2,
        pageType: 'blog',
        hasNoindex: false,
        titleLength: 50,
        hasMetaDescription: true,
        metaDescriptionLength: 150,
      });

      const result = calculator.calculateScore(page, benchmark);

      expect(result.serpSimilarity).toBeLessThan(70);
    });

    test('should heavily penalize noindex', () => {
      const benchmark = createSERPBenchmark({
        medianContentLength: 3000,
        avgContentLength: 3000,
        keywordInTitleRatio: 0.5,
        keywordInH1Ratio: 0.5,
        avgHeadingCount: 5,
        dominantPageType: 'landing',
        urls: [],
      });

      const page = createPageAnalysis({
        contentLength: 3000,
        keywordInTitle: true,
        keywordInH1: true,
        h1Count: 1,
        h2Count: 3,
        h3Count: 2,
        pageType: 'landing',
        hasNoindex: true, // This should hurt a lot
        titleLength: 50,
        hasMetaDescription: true,
        metaDescriptionLength: 150,
      });

      const result = calculator.calculateScore(page, benchmark);

      expect(result.onPageHealth).toBeLessThanOrEqual(50);
    });

    test('should generate recommendations for weak pages', () => {
      const benchmark = createSERPBenchmark({
        medianContentLength: 5000,
        avgContentLength: 5000,
        keywordInTitleRatio: 0.8,
        keywordInH1Ratio: 0.8,
        avgHeadingCount: 10,
        dominantPageType: 'blog',
        urls: [],
      });

      const page = createPageAnalysis({
        contentLength: 1000, // Very short
        keywordInTitle: false, // Missing
        keywordInH1: false, // Missing
        h1Count: 0, // No H1
        h2Count: 0, // No H2
        h3Count: 0,
        pageType: 'landing',
        hasNoindex: false,
        titleLength: 0, // No title
        hasMetaDescription: false, // No meta
      });

      const result = calculator.calculateScore(page, benchmark);

      expect(result.recommendations.length).toBeGreaterThan(3);
      expect(result.recommendations.some(r => r.includes('CRITICAL'))).toBe(true);
    });
  });

  describe('calculateSerpSimilarity', () => {
    test('should return 100 for perfect match', () => {
      const benchmark = createSERPBenchmark({
        medianContentLength: 5000,
        keywordInTitleRatio: 0.8,
        keywordInH1Ratio: 0.8,
        avgHeadingCount: 8,
        dominantPageType: 'service',
      });

      const page = createPageAnalysis({
        contentLength: 5000,
        keywordInTitle: true,
        keywordInH1: true,
        h2Count: 5,
        h3Count: 5,
        pageType: 'service',
      });

      const score = calculator.calculateSerpSimilarity(page, benchmark);
      expect(score).toBe(100);
    });
  });

  describe('calculateContentQuality', () => {
    test('should penalize missing H1', () => {
      const page = createPageAnalysis({
        h1Count: 0,
        h2Count: 3,
        h3Count: 2,
        keywordInH1: false,
      });

      const benchmark = createSERPBenchmark({});

      const score = calculator.calculateContentQuality(page, benchmark);
      expect(score).toBeLessThanOrEqual(75);
    });

    test('should penalize multiple H1s', () => {
      const page = createPageAnalysis({
        h1Count: 3,
        h2Count: 3,
        h3Count: 2,
        keywordInH1: true,
      });

      const benchmark = createSERPBenchmark({});

      const score = calculator.calculateContentQuality(page, benchmark);
      expect(score).toBeLessThanOrEqual(90);
    });
  });

  describe('calculateOnPageHealth', () => {
    test('should return 100 for healthy page', () => {
      const page = createPageAnalysis({
        hasNoindex: false,
        titleLength: 55,
        hasMetaDescription: true,
        metaDescriptionLength: 150,
        h1Count: 1,
        hasCanonicalIssue: false,
      });

      const score = calculator.calculateOnPageHealth(page);
      expect(score).toBe(100);
    });

    test('should penalize long title', () => {
      const page = createPageAnalysis({
        hasNoindex: false,
        titleLength: 80, // Too long
        hasMetaDescription: true,
        metaDescriptionLength: 150,
        h1Count: 1,
      });

      const score = calculator.calculateOnPageHealth(page);
      expect(score).toBeLessThanOrEqual(90);
    });
  });
});
