# 🚀 SEO Competitive Analyzer

A Node.js application for competitive SEO analysis using the DataForSEO API. Compare your pages against Top 10 SERP competitors and get actionable recommendations.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
  - [REST API](#rest-api)
  - [CLI Tool](#cli-tool)
- [API Endpoints](#api-endpoints)
- [Scoring System](#scoring-system)
- [Cost Estimation](#cost-estimation)
- [Project Structure](#project-structure)

## ✨ Features

- **SERP Benchmark Analysis**: Analyze Top 10 Google search results to create competitive benchmarks
- **Page Auditing**: Deep analysis of any URL's SEO metrics
- **Competitive Scoring**: Score pages against SERP benchmarks (0-100)
- **Actionable Recommendations**: Get specific, prioritized improvement suggestions
- **Multi-location Support**: Support for Belgium, France, Switzerland, Netherlands, UK, and more
- **Caching**: Built-in file and Redis caching to reduce API costs
- **REST API**: Full Express-based REST API
- **CLI Tool**: Command-line interface for quick analysis

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR PAGE                                 │
│                        ↓                                     │
│              Compared against                                │
│                        ↓                                     │
│                 TOP 10 SERP                                  │
│           (for the same keyword)                             │
│                        ↓                                     │
│              COMPETITIVE SCORE                               │
│           (Probability to rank)                              │
└─────────────────────────────────────────────────────────────┘
```

### Scoring Formula

```
SEO Score = (SERP Similarity × 0.45) + (Content Quality × 0.35) + (On-Page Health × 0.20)
```

## 📦 Installation

### Prerequisites

- Node.js 18+ 
- npm or yarn
- DataForSEO account ([Register here](https://app.dataforseo.com/register))

### Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd seo-competitive-analyzer

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your DataForSEO credentials
nano .env
```

## ⚙️ Configuration

Edit `.env` file with your settings:

```env
# DataForSEO API Credentials
DATAFORSEO_LOGIN=your_email@example.com
DATAFORSEO_PASSWORD=your_api_key

# Server Configuration
PORT=3000
NODE_ENV=development

# Cache Settings
CACHE_ENABLED=true
CACHE_SERP_HOURS=24

# Redis (optional, for production)
REDIS_URL=redis://localhost:6379
```

## 🚀 Usage

### Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will start at `http://localhost:3000`

### REST API

#### Full Analysis

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.be/services/seo",
    "keyword": "agence seo bruxelles",
    "location": "brussels",
    "language": "fr"
  }'
```

#### Response Example

```json
{
  "finalScore": 72.5,
  "serpSimilarity": 65.0,
  "contentQuality": 80.0,
  "onPageHealth": 85.0,
  "recommendations": [
    "⚠️ 80% of Top 10 have the keyword in their title. Include it in your <title> tag.",
    "💡 Weak structure: You have 3 subheadings vs 8 average in Top 10."
  ],
  "benchmarkStats": {
    "medianContentLength": 4500,
    "keywordInTitleRatio": 80,
    "keywordInH1Ratio": 70,
    "dominantPageType": "service",
    "top10Urls": ["..."]
  },
  "pageAnalysis": {
    "contentLength": 3200,
    "wordCount": 520,
    "keywordInTitle": false,
    "keywordInH1": true,
    "h1Count": 1,
    "h2Count": 3,
    "pageType": "service"
  }
}
```

### CLI Tool

```bash
# Full analysis
node src/cli.js analyze \
  --url https://example.be/seo \
  --keyword "agence seo bruxelles" \
  --location brussels

# Get SERP Top 10
node src/cli.js serp \
  --keyword "plombier bruxelles" \
  --location belgium

# Audit a page
node src/cli.js audit \
  --url https://example.be/page \
  --keyword "keyword"

# Build benchmark
node src/cli.js benchmark \
  --keyword "renovation maison" \
  --location france

# Test API connection
node src/cli.js test-connection
```

## 📚 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/test-connection` | Test DataForSEO connection |
| POST | `/api/analyze` | Full competitive analysis |
| GET | `/api/serp/:keyword` | Get SERP Top 10 results |
| POST | `/api/audit` | Audit a single page |
| POST | `/api/benchmark` | Build SERP benchmark |
| POST | `/api/analyze/batch` | Batch analyze multiple keywords |
| GET | `/api/locations` | List available locations |

### Request/Response Examples

See [API Documentation](docs/API.md) for detailed examples.

## 📊 Scoring System

### SERP Similarity (45%)

Measures how similar your page is to the Top 10:

| Factor | Penalty |
|--------|---------|
| Content < 70% of median | Up to -40 pts |
| Content < 85% of median | Up to -15 pts |
| Missing keyword in title (if 50%+ have it) | -20 pts |
| Missing keyword in H1 (if 50%+ have it) | -20 pts |
| Heading count < 50% of average | -15 pts |
| Different page type | -10 pts |

### Content Quality (35%)

| Factor | Penalty |
|--------|---------|
| No H1 | -25 pts |
| Multiple H1s | -10 pts |
| No H2s | -15 pts |
| Less than 3 headings | -20 pts |
| Over 50 headings | -10 pts |
| No keyword in H1 | -15 pts |

### On-Page Health (20%)

| Factor | Penalty |
|--------|---------|
| noindex tag | -50 pts (BLOCKING) |
| Missing title | -20 pts |
| Title > 60 chars | -10 pts |
| Title < 30 chars | -5 pts |
| No meta description | -15 pts |
| Meta description > 160 chars | -5 pts |
| No H1 | -15 pts |

## 💰 Cost Estimation

DataForSEO API costs per operation:

| Operation | Cost |
|-----------|------|
| SERP call | ~$0.005 |
| On-Page call | ~$0.001 |

### Full Analysis Cost

```
1× SERP call:           $0.005
10× On-Page (Top 10):   $0.010
1× On-Page (your page): $0.001
─────────────────────────────
TOTAL:                  ~$0.016 per analysis
```

### Monthly Estimates

| Volume | Daily Cost | Monthly Cost |
|--------|------------|--------------|
| 100 analyses/day | $1.60 | $48 |
| 500 analyses/day | $8.00 | $240 |
| 1000 analyses/day | $16.00 | $480 |

**Optimizations:**
- Cache SERP results (24h): -50% cost
- Analyze Top 5 instead of Top 10: -30% cost

## 📁 Project Structure

```
seo-competitive-analyzer/
├── src/
│   ├── config/
│   │   ├── index.js         # Config exports
│   │   └── settings.js      # Configuration management
│   │
│   ├── services/
│   │   ├── index.js         # Service exports
│   │   ├── dataForSeoClient.js  # DataForSEO API client
│   │   ├── serpAnalyzer.js  # SERP analysis logic
│   │   ├── pageAuditor.js   # Page auditing logic
│   │   └── scoreCalculator.js   # Scoring logic
│   │
│   ├── models/
│   │   └── index.js         # Data models & schemas
│   │
│   ├── api/
│   │   ├── index.js         # API exports
│   │   └── routes.js        # Express routes
│   │
│   ├── utils/
│   │   ├── index.js         # Utils exports
│   │   ├── logger.js        # Winston logger
│   │   ├── cache.js         # File & Redis cache
│   │   └── retry.js         # Retry logic
│   │
│   ├── index.js             # Main server entry
│   └── cli.js               # CLI tool
│
├── tests/                    # Test files
├── cache/                    # File cache directory
├── logs/                     # Log files (production)
│
├── .env.example             # Environment template
├── .env                     # Environment config (create this)
├── package.json
└── README.md
```

## 🌍 Available Locations

| Location | Code | Country |
|----------|------|---------|
| belgium | 2056 | Belgium (national) |
| brussels | 2057 | Belgium |
| flanders | 2058 | Belgium |
| wallonia | 2059 | Belgium |
| france | 2250 | France (national) |
| paris | 1006094 | France |
| lyon | 1006643 | France |
| marseille | 1006544 | France |
| switzerland | 2756 | Switzerland |
| luxembourg | 2442 | Luxembourg |
| netherlands | 2528 | Netherlands |
| amsterdam | 1010543 | Netherlands |
| uk | 2826 | United Kingdom |
| london | 1006886 | United Kingdom |

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch
```

## 📝 License

MIT License - see [LICENSE](LICENSE) for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📞 Support

- DataForSEO Documentation: https://docs.dataforseo.com/v3/
- DataForSEO Support: support@dataforseo.com
