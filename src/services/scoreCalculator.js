/**
 * SEO Score Calculator
 * Calculates competitive SEO score based on page vs SERP benchmark
 */

import { config } from '../config/index.js';
import { logger } from '../utils/index.js';

export class SEOScoreCalculator {
  /**
   * Calculate the complete SEO score
   * 
   * Formula:
   * SEO Score = (SERP_similarity × 0.45) + (Content_quality × 0.35) + (OnPage_health × 0.20)
   */
  calculateScore(page, benchmark) {
    const serpScore = this.calculateSerpSimilarity(page, benchmark);
    const contentScore = this.calculateContentQuality(page, benchmark);
    const onPageScore = this.calculateOnPageHealth(page);

    const finalScore = 
      serpScore * config.scoring.serpSimilarity +
      contentScore * config.scoring.contentQuality +
      onPageScore * config.scoring.onPageHealth;

    const recommendations = this.generateRecommendations(
      page, benchmark, serpScore, contentScore, onPageScore
    );

    const result = {
      finalScore: Math.round(finalScore * 10) / 10,
      serpSimilarity: Math.round(serpScore * 10) / 10,
      contentQuality: Math.round(contentScore * 10) / 10,
      onPageHealth: Math.round(onPageScore * 10) / 10,
      recommendations,
    };

    logger.info('\n🎯 SEO Score calculated:');
    logger.info(`  - Final Score: ${result.finalScore}/100`);
    logger.info(`  - SERP Similarity: ${result.serpSimilarity}/100`);
    logger.info(`  - Content Quality: ${result.contentQuality}/100`);
    logger.info(`  - On-Page Health: ${result.onPageHealth}/100`);

    return result;
  }

  calculateSerpSimilarity(page, benchmark) {
  let score = 70;

  const contentRatio = benchmark.medianContentLength > 0 
    ? page.contentLength / benchmark.medianContentLength 
    : 0;

  if (contentRatio < 0.5) {
    score -= 30;
  } else if (contentRatio < 0.7) {
    const penalty = (0.7 - contentRatio) * 60;
    score -= Math.min(penalty, 25);
  } else if (contentRatio < 0.85) {
    const penalty = (0.85 - contentRatio) * 40;
    score -= Math.min(penalty, 10);
  } else if (contentRatio >= 0.85 && contentRatio < 1) {
    score += 5;
  } else if (contentRatio >= 1 && contentRatio < 1.5) {
    score += 15;
  } else if (contentRatio >= 1.5 && contentRatio < 2) {
    score += 22;
  } else if (contentRatio >= 2) {
    score += 28;
  }

  if (page.keywordInTitle) {
    if (benchmark.keywordInTitleRatio >= 0.7) {
      score += 5;
    } else {
      score += 8;
    }
  } else {
    if (benchmark.keywordInTitleRatio >= 0.7) {
      score -= 15;
    } else if (benchmark.keywordInTitleRatio >= 0.5) {
      score -= 10;
    } else if (benchmark.keywordInTitleRatio >= 0.3) {
      score -= 5;
    }
  }

  if (page.keywordInH1) {
    if (benchmark.keywordInH1Ratio >= 0.7) {
      score += 5;
    } else {
      score += 8;
    }
  } else {
    if (benchmark.keywordInH1Ratio >= 0.7) {
      score -= 15;
    } else if (benchmark.keywordInH1Ratio >= 0.5) {
      score -= 10;
    } else if (benchmark.keywordInH1Ratio >= 0.3) {
      score -= 5;
    }
  }

  const h2Ratio = benchmark.medianH2Count > 0 ? page.h2Count / benchmark.medianH2Count : 1;
  const totalHeadings = page.h2Count + page.h3Count;
  
  if (totalHeadings < benchmark.avgHeadingCount * 0.5) {
    score -= 10;
  } else if (h2Ratio >= 1.5) {
    score += 5;
  } else if (h2Ratio >= 1) {
    score += 2;
  }

  if (page.pageType !== benchmark.dominantPageType) {
    score -= 5;
  } else {
    score += 2;
  }

  return Math.max(0, Math.min(100, score));
}

calculateContentQuality(page, benchmark) {
  let score = 60;

  if (page.h1Count === 0) {
    score -= 20;
  } else if (page.h1Count === 1) {
    score += 15;
  } else {
    score += 5;
  }

  if (page.h2Count === 0) {
    score -= 15;
  } else if (page.h2Count >= 10) {
    score += 15;
  } else if (page.h2Count >= 5) {
    score += 10;
  } else if (page.h2Count >= 3) {
    score += 5;
  }

  if (page.h3Count >= 5) {
    score += 5;
  } else if (page.h3Count >= 2) {
    score += 2;
  }

  const totalHeadings = page.h2Count + page.h3Count;
  if (totalHeadings >= 20) {
    score += 5;
  }

  if (page.keywordInH1) {
    score += 10;
  } else {
    score -= 5;
  }

  if (page.keywordInTitle) {
    score += 5;
  }

  return Math.max(0, Math.min(100, score));
}

calculateOnPageHealth(page) {
  let score = 50;

  if (page.hasNoindex) {
    return 0;
  }

  if (page.titleLength === 0) {
    score -= 20;
  } else if (page.titleLength >= 30 && page.titleLength <= 60) {
    score += 20;
  } else if (page.titleLength > 60 && page.titleLength <= 70) {
    score += 10;
  } else if (page.titleLength > 70) {
    score += 5;
  } else if (page.titleLength < 30) {
    score += 10;
  }

  if (!page.hasMetaDescription) {
    score -= 10;
  } else if (page.metaDescriptionLength >= 120 && page.metaDescriptionLength <= 160) {
    score += 20;
  } else if (page.metaDescriptionLength > 160) {
    score += 10;
  } else {
    score += 12;
  }

  if (page.h1Count === 1) {
    score += 15;
  } else if (page.h1Count > 1) {
    score += 5;
  } else {
    score -= 10;
  }

  if (page.hasCanonicalIssue) {
    score -= 10;
  } else {
    score += 5;
  }

  return Math.max(0, Math.min(100, score));
}

  calculateContentQuality(page, benchmark) {
    let score = 100;

    if (page.h1Count === 0) {
      score -= 25;
    } else if (page.h1Count > 1) {
      score -= 10;
    }

    if (page.h2Count === 0) {
      score -= 15;
    }

    const totalHeadings = page.h2Count + page.h3Count;
    if (totalHeadings < 3) {
      score -= 20;
    } else if (totalHeadings > 50) {
      score -= 10;
    }

    if (!page.keywordInH1) {
      score -= 15;
    }

    return Math.max(0, score);
  }

  calculateOnPageHealth(page) {
    let score = 100;

    if (page.hasNoindex) {
      score -= 50;
    }

    if (page.titleLength === 0) {
      score -= 20;
    } else if (page.titleLength > 60) {
      score -= 10;
    } else if (page.titleLength < 30) {
      score -= 5;
    }

    if (!page.hasMetaDescription) {
      score -= 15;
    } else if (page.metaDescriptionLength > 160) {
      score -= 5;
    }

    if (page.h1Count === 0) {
      score -= 15;
    }

    if (page.hasCanonicalIssue) {
      score -= 10;
    }

    return Math.max(0, score);
  }

  generateRecommendations(page, benchmark, serpScore, contentScore, onPageScore) {
    const finalScore = (serpScore * 0.45) + (contentScore * 0.35) + (onPageScore * 0.20);
    
    const contentRatio = benchmark.medianContentLength > 0 
      ? page.contentLength / benchmark.medianContentLength 
      : 1;
    const wordCountEstimate = page.wordCount || Math.round(page.contentLength / 5);
    const totalHeadings = page.h2Count + page.h3Count;
    const h2Ratio = benchmark.medianH2Count > 0 ? page.h2Count / benchmark.medianH2Count : 1;

    const critical = [];
    const warnings = [];
    const improvements = [];
    const strengths = [];
    const opportunities = [];
    const quickWins = [];

    // CRITICAL ISSUES
    if (page.hasNoindex) {
      critical.push({
        category: 'Indexability',
        issue: 'Page has noindex tag',
        impact: 'Page cannot appear in search results',
        action: 'Remove the noindex meta tag or X-Robots-Tag header immediately',
        priority: 1
      });
    }

    if (page.h1Count === 0) {
      critical.push({
        category: 'Content Structure',
        issue: 'Missing H1 tag',
        impact: 'Search engines cannot identify the main topic',
        action: 'Add an H1 heading with your target keyword',
        priority: 2
      });
    }

    if (page.titleLength === 0) {
      critical.push({
        category: 'Meta Tags',
        issue: 'Missing title tag',
        impact: 'No title displayed in search results',
        action: 'Add a compelling <title> tag with your target keyword (50-60 characters)',
        priority: 1
      });
    }

    // CONTENT ANALYSIS
    if (contentRatio < 0.5) {
      const targetWords = Math.round(benchmark.medianContentLength / 5);
      const wordsNeeded = targetWords - wordCountEstimate;
      critical.push({
        category: 'Content Length',
        issue: `Content is ${Math.round((1 - contentRatio) * 100)}% shorter than competitors`,
        impact: 'Very low chance of ranking - content too thin',
        action: `Add ${wordsNeeded.toLocaleString()} more words. Current: ${wordCountEstimate.toLocaleString()} | Target: ${targetWords.toLocaleString()} words`,
        priority: 1
      });
    } else if (contentRatio < 0.7) {
      const wordsNeeded = Math.round((benchmark.medianContentLength * 0.85 - page.contentLength) / 5);
      warnings.push({
        category: 'Content Length',
        issue: `Content is ${Math.round((1 - contentRatio) * 100)}% below SERP median`,
        impact: 'Reduced ranking potential',
        action: `Add approximately ${wordsNeeded.toLocaleString()} more words to match competitors`,
        priority: 2
      });
    } else if (contentRatio >= 2) {
      strengths.push(`🏆 Outstanding content depth - ${Math.round((contentRatio - 1) * 100)}% more than competitors (${wordCountEstimate.toLocaleString()} words)`);
      opportunities.push({
        type: 'Content Optimization',
        suggestion: 'Your content is very comprehensive. Consider breaking into subtopics or creating a content hub with internal links to capture more long-tail keywords.'
      });
    } else if (contentRatio >= 1.5) {
      strengths.push(`💪 Excellent content depth - ${Math.round((contentRatio - 1) * 100)}% above median (${wordCountEstimate.toLocaleString()} words)`);
    } else if (contentRatio >= 1) {
      strengths.push(`✅ Competitive content length (${wordCountEstimate.toLocaleString()} words)`);
    }

    // KEYWORD OPTIMIZATION
    if (!page.keywordInTitle) {
      if (benchmark.keywordInTitleRatio >= 0.7) {
        warnings.push({
          category: 'Title Optimization',
          issue: 'Target keyword missing from title',
          impact: `${Math.round(benchmark.keywordInTitleRatio * 100)}% of top-ranking pages include it`,
          action: 'Add the target keyword naturally to your title tag',
          priority: 2
        });
      }
    } else {
      strengths.push('✅ Keyword optimized in title tag');
    }

    if (!page.keywordInH1) {
      if (benchmark.keywordInH1Ratio >= 0.7) {
        warnings.push({
          category: 'H1 Optimization',
          issue: 'Target keyword missing from H1',
          impact: `${Math.round(benchmark.keywordInH1Ratio * 100)}% of top-ranking pages include it`,
          action: 'Incorporate the target keyword naturally into your main heading',
          priority: 2
        });
      }
    } else {
      strengths.push('✅ Keyword optimized in H1 heading');
    }

    // HEADING STRUCTURE
    if (page.h1Count > 1) {
      warnings.push({
        category: 'HTML Structure',
        issue: `Multiple H1 tags detected (${page.h1Count})`,
        impact: 'Confuses search engines about main topic',
        action: 'Keep only one H1 tag per page. Convert others to H2 tags',
        priority: 3
      });
    }

    if (page.h2Count === 0) {
      warnings.push({
        category: 'Content Structure',
        issue: 'No H2 subheadings',
        impact: 'Poor content organization and reduced readability',
        action: 'Add H2 subheadings to break up content into logical sections',
        priority: 2
      });
    } else if (h2Ratio >= 1.5) {
      strengths.push(`💪 Excellent heading structure - ${page.h2Count} H2 tags (${Math.round((h2Ratio - 1) * 100)}% above median)`);
    } else if (h2Ratio >= 1) {
      strengths.push(`✅ Good heading structure with ${page.h2Count} H2 tags`);
    }

    if (totalHeadings >= 20) {
      strengths.push(`💪 Comprehensive content structure with ${totalHeadings} subheadings`);
    }

    // TECHNICAL SEO
    if (page.titleLength > 60) {
      quickWins.push({
        category: 'Title Length',
        issue: `Title is ${page.titleLength} characters`,
        action: `Shorten to 50-60 characters. Currently ${page.titleLength - 60} chars over limit.`
      });
    } else if (page.titleLength >= 30 && page.titleLength <= 60) {
      strengths.push(`✅ Optimal title length (${page.titleLength} chars)`);
    }

    if (!page.hasMetaDescription) {
      warnings.push({
        category: 'Meta Description',
        issue: 'Missing meta description',
        impact: 'Google will auto-generate snippet',
        action: 'Add a compelling meta description (150-160 chars)',
        priority: 2
      });
    } else if (page.metaDescriptionLength > 160) {
      quickWins.push({
        category: 'Meta Description',
        issue: `Meta description is ${page.metaDescriptionLength} characters`,
        action: `Trim to 150-160 characters. Remove ${page.metaDescriptionLength - 160} characters.`
      });
    } else {
      strengths.push(`✅ Optimal meta description length (${page.metaDescriptionLength} chars)`);
    }

    // PAGE TYPE ANALYSIS
    if (page.pageType !== benchmark.dominantPageType) {
      if (finalScore >= 90) {
        opportunities.push({
          type: 'Search Intent',
          suggestion: `Your '${page.pageType}' page is outperforming despite Top 10 being '${benchmark.dominantPageType}' pages. This is a competitive advantage.`
        });
      } else {
        improvements.push({
          category: 'Search Intent',
          issue: `Page type mismatch: yours is '${page.pageType}', Top 10 is '${benchmark.dominantPageType}'`,
          action: 'Analyze if your content format matches what users are looking for'
        });
      }
    } else {
      strengths.push(`✅ Content format matches search intent ('${page.pageType}')`);
    }

    // SCORE-BASED OPPORTUNITIES
    if (finalScore >= 95) {
      opportunities.push({
        type: 'Featured Snippets',
        suggestion: 'Target featured snippets by adding a clear definition paragraph, FAQ section, or step-by-step list near the top.'
      });
      opportunities.push({
        type: 'Topic Authority',
        suggestion: 'Build a content cluster: Create 5-10 supporting articles linking back to this pillar page.'
      });
      opportunities.push({
        type: 'Backlink Acquisition',
        suggestion: 'This content is link-worthy. Reach out to sites linking to competitors with your superior resource.'
      });
    } else if (finalScore >= 85) {
      opportunities.push({
        type: 'Content Enhancement',
        suggestion: 'Add unique value: original data, expert quotes, case studies, or custom graphics.'
      });
      opportunities.push({
        type: 'User Experience',
        suggestion: 'Improve engagement: add table of contents, improve page speed, ensure mobile optimization.'
      });
    }

    if (finalScore >= 80) {
      opportunities.push({
        type: 'Schema Markup',
        suggestion: 'Implement structured data (Article, FAQ, HowTo schema) for rich results.'
      });
      opportunities.push({
        type: 'Internal Linking',
        suggestion: 'Ensure this page receives links from related high-authority pages on your site.'
      });
    }

    // BUILD OUTPUT
    const output = [];

    let scoreEmoji, scoreMessage;
    if (finalScore >= 95) {
      scoreEmoji = '🏆';
      scoreMessage = 'EXCELLENT - Your page is highly competitive and ready to rank!';
    } else if (finalScore >= 85) {
      scoreEmoji = '🌟';
      scoreMessage = 'VERY GOOD - Minor optimizations can push you to the top.';
    } else if (finalScore >= 70) {
      scoreEmoji = '👍';
      scoreMessage = 'GOOD - Some improvements needed to compete effectively.';
    } else if (finalScore >= 50) {
      scoreEmoji = '⚠️';
      scoreMessage = 'NEEDS WORK - Significant optimizations required.';
    } else {
      scoreEmoji = '🚨';
      scoreMessage = 'CRITICAL - Major issues preventing ranking potential.';
    }

    output.push(`${scoreEmoji} OVERALL: ${scoreMessage}`);

    if (critical.length > 0) {
      output.push(`\n🚨 CRITICAL ISSUES (${critical.length}):`);
      critical.forEach((item, i) => {
        output.push(`   ${i + 1}. [${item.category}] ${item.issue}`);
        output.push(`      Impact: ${item.impact}`);
        output.push(`      Action: ${item.action}`);
      });
    }

    if (warnings.length > 0) {
      output.push(`\n⚠️ WARNINGS (${warnings.length}):`);
      warnings.forEach((item, i) => {
        output.push(`   ${i + 1}. [${item.category}] ${item.issue}`);
        if (item.impact) output.push(`      Impact: ${item.impact}`);
        output.push(`      Action: ${item.action}`);
      });
    }

    if (quickWins.length > 0) {
      output.push(`\n⚡ QUICK WINS (${quickWins.length}):`);
      quickWins.forEach((item, i) => {
        output.push(`   ${i + 1}. [${item.category}] ${item.issue}`);
        output.push(`      Action: ${item.action}`);
      });
    }

    if (strengths.length > 0) {
      output.push(`\n💪 STRENGTHS (${strengths.length}):`);
      strengths.forEach(s => output.push(`   ${s}`));
    }

    if (opportunities.length > 0 && finalScore >= 70) {
      output.push(`\n🚀 GROWTH OPPORTUNITIES:`);
      opportunities.slice(0, 4).forEach((item, i) => {
        output.push(`   ${i + 1}. [${item.type}] ${item.suggestion}`);
      });
    }

    // BENCHMARK TABLE
    output.push(`\n📊 COMPETITIVE BENCHMARK:`);
    output.push(`   ┌──────────────────────┬───────────────┬───────────┬────────┐`);
    output.push(`   │ Metric               │ Top 10 Median │ Your Page │ Status │`);
    output.push(`   ├──────────────────────┼───────────────┼───────────┼────────┤`);
    output.push(`   │ Content Length       │ ${benchmark.medianContentLength.toLocaleString().padStart(13)} │ ${page.contentLength.toLocaleString().padStart(9)} │ ${contentRatio >= 1 ? '  ✅  ' : contentRatio >= 0.85 ? '  🔶  ' : '  ❌  '} │`);
    output.push(`   │ Word Count (est.)    │ ${Math.round(benchmark.medianContentLength/5).toLocaleString().padStart(13)} │ ${wordCountEstimate.toLocaleString().padStart(9)} │ ${contentRatio >= 1 ? '  ✅  ' : contentRatio >= 0.85 ? '  🔶  ' : '  ❌  '} │`);
    output.push(`   │ H2 Headings          │ ${benchmark.medianH2Count.toString().padStart(13)} │ ${page.h2Count.toString().padStart(9)} │ ${h2Ratio >= 1 ? '  ✅  ' : h2Ratio >= 0.5 ? '  🔶  ' : '  ❌  '} │`);
    output.push(`   │ Keyword in Title     │ ${(Math.round(benchmark.keywordInTitleRatio * 100) + '%').padStart(13)} │ ${(page.keywordInTitle ? 'Yes' : 'No').padStart(9)} │ ${page.keywordInTitle ? '  ✅  ' : '  ❌  '} │`);
    output.push(`   │ Keyword in H1        │ ${(Math.round(benchmark.keywordInH1Ratio * 100) + '%').padStart(13)} │ ${(page.keywordInH1 ? 'Yes' : 'No').padStart(9)} │ ${page.keywordInH1 ? '  ✅  ' : '  ❌  '} │`);
    output.push(`   └──────────────────────┴───────────────┴───────────┴────────┘`);

    output.push(`\n🔗 TOP COMPETITORS ANALYZED:`);
    benchmark.urls.slice(0, 5).forEach((url, i) => {
      try {
        const domain = new URL(url).hostname.replace('www.', '');
        output.push(`   ${i + 1}. ${domain}`);
      } catch {
        output.push(`   ${i + 1}. ${url.substring(0, 50)}`);
      }
    });
    if (benchmark.urls.length > 5) {
      output.push(`   ... and ${benchmark.urls.length - 5} more`);
    }

    return output;
  }
}

export default SEOScoreCalculator;