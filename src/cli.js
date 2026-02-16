#!/usr/bin/env node

/**
 * SEO Competitive Analyzer - CLI Tool
 * 
 * Command line interface for running SEO analysis
 * 
 * Usage:
 *   node src/cli.js analyze --url https://example.com --keyword "seo agency"
 *   node src/cli.js serp --keyword "seo agency" --location belgium
 *   node src/cli.js test-connection
 */

import { config, validateConfig } from './config/index.js';
import { logger } from './utils/index.js';
import {
  DataForSEOClient,
  SERPAnalyzer,
  PageAuditor,
  SEOScoreCalculator,
} from './services/index.js';

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const command = args[0];
  const options = {};

  for (let i = 1; i < args.length; i += 2) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      options[key] = args[i + 1];
    }
  }

  return { command, options };
}

// Display help
function showHelp() {
  console.log(`
╔═══════════════════════════════════════════════════════════════════╗
║           SEO COMPETITIVE ANALYZER - CLI                          ║
╚═══════════════════════════════════════════════════════════════════╝

USAGE:
  node src/cli.js <command> [options]

COMMANDS:
  analyze           Full competitive analysis
  serp              Get SERP Top 10 results
  audit             Audit a single page
  benchmark         Build SERP benchmark
  test-connection   Test DataForSEO API connection
  help              Show this help message

OPTIONS:
  --url <url>           URL to analyze
  --keyword <keyword>   Target keyword
  --location <location> Location (default: belgium)
  --language <lang>     Language (default: fr)

EXAMPLES:
  # Full analysis
  node src/cli.js analyze --url https://example.be/seo --keyword "agence seo bruxelles"

  # Get SERP Top 10
  node src/cli.js serp --keyword "plombier bruxelles" --location brussels

  # Audit a page
  node src/cli.js audit --url https://example.be/page --keyword "keyword"

  # Build benchmark
  node src/cli.js benchmark --keyword "renovation maison" --location france

AVAILABLE LOCATIONS:
  belgium, brussels, flanders, wallonia
  france, paris, lyon, marseille
  switzerland, luxembourg
  netherlands, amsterdam
  uk, london
`);
}

// Test API connection
async function testConnection() {
  console.log('\n🔌 Testing DataForSEO API connection...\n');
  
  try {
    validateConfig();
    const client = new DataForSEOClient();
    const isConnected = await client.testConnection();
    
    if (isConnected) {
      console.log('✅ API connection successful!\n');
    } else {
      console.log('❌ API connection failed.\n');
      process.exit(1);
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Full competitive analysis
async function runAnalysis(options) {
  const { url, keyword, location = 'belgium', language = 'fr' } = options;

  if (!url || !keyword) {
    console.log('\n❌ Error: --url and --keyword are required\n');
    showHelp();
    process.exit(1);
  }

  console.log('\n' + '═'.repeat(80));
  console.log('🚀 SEO COMPETITIVE ANALYZER');
  console.log('═'.repeat(80));
  console.log(`\n📌 URL: ${url}`);
  console.log(`📌 Keyword: "${keyword}"`);
  console.log(`📌 Location: ${location}`);
  console.log(`📌 Language: ${language}\n`);

  try {
    validateConfig();
    
    const client = new DataForSEOClient();
    const serpAnalyzer = new SERPAnalyzer(client);
    const pageAuditor = new PageAuditor(client);
    const scoreCalculator = new SEOScoreCalculator();

    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    // 1. Build benchmark
    const benchmark = await serpAnalyzer.buildSerpBenchmark(
      keyword,
      locationCode,
      language
    );

    // 2. Audit page
    const pageAnalysis = await pageAuditor.auditPage(url, keyword);

    // 3. Calculate score
    const results = scoreCalculator.calculateScore(pageAnalysis, benchmark);

    // 4. Display results
    console.log('\n' + '═'.repeat(80));
    console.log('📊 ANALYSIS RESULTS');
    console.log('═'.repeat(80));
    
    console.log(`\n🎯 OVERALL SEO SCORE: ${results.finalScore}/100`);
    console.log('\n   Score Breakdown:');
    console.log(`   • SERP Similarity (45%):  ${results.serpSimilarity}/100`);
    console.log(`   • Content Quality (35%):  ${results.contentQuality}/100`);
    console.log(`   • On-Page Health (20%):   ${results.onPageHealth}/100`);

    console.log('\n📈 BENCHMARK (Top 10 SERP):');
    console.log(`   • Median content length: ${benchmark.medianContentLength} chars`);
    console.log(`   • Keyword in title: ${Math.round(benchmark.keywordInTitleRatio * 100)}%`);
    console.log(`   • Keyword in H1: ${Math.round(benchmark.keywordInH1Ratio * 100)}%`);
    console.log(`   • Dominant page type: ${benchmark.dominantPageType}`);

    console.log('\n📄 YOUR PAGE:');
    console.log(`   • Content length: ${pageAnalysis.contentLength} chars`);
    console.log(`   • Word count: ${pageAnalysis.wordCount}`);
    console.log(`   • Keyword in title: ${pageAnalysis.keywordInTitle ? '✅ Yes' : '❌ No'}`);
    console.log(`   • Keyword in H1: ${pageAnalysis.keywordInH1 ? '✅ Yes' : '❌ No'}`);
    console.log(`   • Page type: ${pageAnalysis.pageType}`);

    console.log('\n📋 RECOMMENDATIONS:');
    results.recommendations.forEach((rec, i) => {
      console.log(`\n   ${i + 1}. ${rec}`);
    });

    console.log('\n' + '═'.repeat(80) + '\n');

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Get SERP Top 10
async function getSerpResults(options) {
  const { keyword, location = 'belgium', language = 'fr' } = options;

  if (!keyword) {
    console.log('\n❌ Error: --keyword is required\n');
    showHelp();
    process.exit(1);
  }

  console.log(`\n🔍 Fetching SERP Top 10 for: "${keyword}"\n`);

  try {
    validateConfig();
    
    const client = new DataForSEOClient();
    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    const serpData = await client.getSerpResults(keyword, locationCode, language);

    const items = serpData.tasks[0].result[0].items || [];
    const organic = items.filter(item => item.type === 'organic').slice(0, 10);

    console.log('═'.repeat(80));
    console.log(`📊 TOP 10 RESULTS for "${keyword}" (${location})`);
    console.log('═'.repeat(80) + '\n');

    organic.forEach((result, index) => {
      console.log(`#${index + 1} - ${result.title}`);
      console.log(`    🔗 ${result.url}`);
      console.log(`    📍 ${result.domain}`);
      console.log('');
    });

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Audit a page
async function auditPage(options) {
  const { url, keyword } = options;

  if (!url || !keyword) {
    console.log('\n❌ Error: --url and --keyword are required\n');
    showHelp();
    process.exit(1);
  }

  console.log(`\n🔎 Auditing page: ${url}\n`);

  try {
    validateConfig();
    
    const client = new DataForSEOClient();
    const pageAuditor = new PageAuditor(client);

    const analysis = await pageAuditor.auditPage(url, keyword);

    console.log('\n═'.repeat(80));
    console.log('📄 PAGE AUDIT RESULTS');
    console.log('═'.repeat(80) + '\n');

    console.log('📊 Content Metrics:');
    console.log(`   • Content length: ${analysis.contentLength} chars`);
    console.log(`   • Word count: ${analysis.wordCount || 'N/A'}`);
    console.log(`   • H1 count: ${analysis.h1Count}`);
    console.log(`   • H2 count: ${analysis.h2Count}`);
    console.log(`   • H3 count: ${analysis.h3Count}`);

    console.log('\n🎯 Keyword Optimization:');
    console.log(`   • Keyword in title: ${analysis.keywordInTitle ? '✅ Yes' : '❌ No'}`);
    console.log(`   • Keyword in H1: ${analysis.keywordInH1 ? '✅ Yes' : '❌ No'}`);

    console.log('\n⚙️ Technical:');
    console.log(`   • Title length: ${analysis.titleLength} chars`);
    console.log(`   • Has meta description: ${analysis.hasMetaDescription ? '✅ Yes' : '❌ No'}`);
    console.log(`   • Meta description length: ${analysis.metaDescriptionLength} chars`);
    console.log(`   • Has noindex: ${analysis.hasNoindex ? '⚠️ Yes' : '✅ No'}`);
    console.log(`   • Page type: ${analysis.pageType}`);

    console.log('\n' + '═'.repeat(80) + '\n');

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Build benchmark
async function buildBenchmark(options) {
  const { keyword, location = 'belgium', language = 'fr' } = options;

  if (!keyword) {
    console.log('\n❌ Error: --keyword is required\n');
    showHelp();
    process.exit(1);
  }

  console.log(`\n📊 Building SERP benchmark for: "${keyword}"\n`);

  try {
    validateConfig();
    
    const client = new DataForSEOClient();
    const serpAnalyzer = new SERPAnalyzer(client);
    const locationCode = config.locationCodes[location.toLowerCase()] || 2056;

    const benchmark = await serpAnalyzer.buildSerpBenchmark(
      keyword,
      locationCode,
      language
    );

    console.log('\n═'.repeat(80));
    console.log('📊 SERP BENCHMARK');
    console.log('═'.repeat(80) + '\n');

    console.log('📏 Content Metrics:');
    console.log(`   • Median content length: ${benchmark.medianContentLength} chars`);
    console.log(`   • Average content length: ${Math.round(benchmark.avgContentLength)} chars`);
    console.log(`   • Median H2 count: ${benchmark.medianH2Count}`);
    console.log(`   • Median H3 count: ${benchmark.medianH3Count}`);
    console.log(`   • Average heading count: ${Math.round(benchmark.avgHeadingCount)}`);

    console.log('\n🎯 Keyword Optimization:');
    console.log(`   • Keyword in title: ${Math.round(benchmark.keywordInTitleRatio * 100)}% of Top 10`);
    console.log(`   • Keyword in H1: ${Math.round(benchmark.keywordInH1Ratio * 100)}% of Top 10`);

    console.log('\n📄 Page Type:');
    console.log(`   • Dominant type: ${benchmark.dominantPageType}`);

    console.log('\n🔗 Analyzed URLs:');
    benchmark.urls.forEach((url, i) => {
      console.log(`   ${i + 1}. ${url}`);
    });

    console.log('\n' + '═'.repeat(80) + '\n');

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Main CLI handler
async function main() {
  const { command, options } = parseArgs();

  switch (command) {
    case 'analyze':
      await runAnalysis(options);
      break;
    case 'serp':
      await getSerpResults(options);
      break;
    case 'audit':
      await auditPage(options);
      break;
    case 'benchmark':
      await buildBenchmark(options);
      break;
    case 'test-connection':
      await testConnection();
      break;
    case 'help':
    case '--help':
    case '-h':
      showHelp();
      break;
    default:
      showHelp();
      break;
  }
}

main().catch(error => {
  console.error(`\n❌ Fatal error: ${error.message}\n`);
  process.exit(1);
});
