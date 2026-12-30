#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';



const articles = [
  {
    ticker: 'QCOM',
    displayTicker: 'QCOM',
    firstPublishPrice: 177.01,
    firstPublishText: '$177.01',
    articlePath: 'research/qcom/index.html',
    priceSource: 'yahoo',
    yahooSymbol: 'QCOM',
  },
  {
    ticker: 'SYRUP',
    displayTicker: 'SYRUP',
    firstPublishPrice: 0.2496,
    firstPublishText: '$0.2496',
    articlePath: 'research/maple/index.html',
    priceSource: 'coingecko',
    coinGeckoId: 'syrup',
  },
  {
    ticker: 'GLXY',
    displayTicker: 'GLXY',
    firstPublishPrice: 26.28,
    firstPublishText: '$26.28',
    articlePath: 'research/galaxy/index.html',
    priceSource: 'yahoo',
    yahooSymbol: 'GLXY',
  }
];

function money(value, decimals = value < 1 ? 4 : 2) {
  return `$${Number(value).toFixed(decimals)}`;
}

function returnText(first, current) {
  const ret = ((current / first) - 1) * 100;
  const sign = ret >= 0 ? '+' : '−';
  return `${sign}${Math.abs(ret).toFixed(1)}%`;
}

function returnClass(ret) {
  return ret.startsWith('+') ? 'up' : 'down';
}

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Yahoo and CoinGecko intermittently reject or rate-limit requests from
// GitHub-hosted runners (HTTP 403/429/5xx or dropped connections), which made
// this job fail in seconds on some days while succeeding on others. Retry
// transient failures with backoff before giving up.
async function fetchJsonWithRetry(url, label, attempts = 4) {
  const delays = [2000, 5000, 12000];
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': BROWSER_UA } });
      if (response.ok) return await response.json();
      const retryable = response.status === 403 || response.status === 429 || response.status >= 500;
      lastError = new Error(`${label} HTTP ${response.status}`);
      if (!retryable) throw lastError;
    } catch (error) {
      if (error === lastError) throw error;
      lastError = error;
    }
    if (attempt < attempts) {
      console.log(`${label}: attempt ${attempt} failed (${lastError.message}); retrying...`);
      await sleep(delays[attempt - 1]);
    }
  }
  throw lastError;
}

async function yahooPrice(symbol) {
  let lastError;
  for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1m`;
      const data = await fetchJsonWithRetry(url, `Yahoo ${symbol} (${host})`);
      const price = data.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (!Number.isFinite(price)) throw new Error(`Yahoo ${symbol} returned no regularMarketPrice`);
      const asOf = data.chart.result[0].meta.regularMarketTime;
      return { price, asOf };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function coinGeckoPrice(id) {
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd&include_last_updated_at=true`;
  const data = await fetchJsonWithRetry(url, `CoinGecko ${id}`);
  const price = data?.[id]?.usd;
  if (!Number.isFinite(price)) throw new Error(`CoinGecko ${id} returned no usd price`);
  return { price, asOf: data[id].last_updated_at };
}

async function priceFor(article) {
  if (article.priceSource === 'yahoo') return yahooPrice(article.yahooSymbol);
  if (article.priceSource === 'coingecko') return coinGeckoPrice(article.coinGeckoId);
  throw new Error(`Unknown price source for ${article.ticker}`);
}

function performanceBlock(article, currentPrice, ret) {
  return `<div class="research-performance" aria-label="Performance since first publish"><div><span class="label">Ticker</span><span class="value">${article.displayTicker}</span></div><div><span class="label">Price at first publish</span><span class="value">${article.firstPublishText}</span></div><div><span class="label">Price snapshot (USD)</span><span class="value">${money(currentPrice)}</span></div><div class="${returnClass(ret)}"><span class="label">Price change since publication</span><span class="value">${ret}</span></div></div>`;
}

function replaceOnce(text, regex, replacement, label) {
  // Fail only when the expected markup is absent. A replacement that
  // produces identical text (e.g. a same-day re-run with an unchanged
  // price) is a successful no-op, not an error.
  regex.lastIndex = 0;
  if (!regex.test(text)) throw new Error(`No match found for ${label}`);
  regex.lastIndex = 0;
  return text.replace(regex, replacement);
}

const pages = new Map();
for (const path of ['index.html', 'research/index.html']) {
  pages.set(path, await readFile(path, 'utf8'));
}
let successes = 0;
for (const article of articles) {
  let quote;
  try {
    quote = await priceFor(article);
    if (!(quote.price > 0 && Number.isFinite(quote.asOf) && quote.asOf > 0)) {
      throw new Error('Missing quote or timestamp');
    }
  } catch (error) {
    console.warn(article.ticker, 'keeping the previous quote and date.', error.message);
    continue;
  }
  const date = new Date(quote.asOf * 1000);
  const format = month => date.toLocaleDateString('en-US', {
    month, day: 'numeric', year: 'numeric', timeZone: 'America/Toronto'
  });
  const ret = returnText(article.firstPublishPrice, quote.price);
  let html = await readFile(article.articlePath, 'utf8');
  const stamp = /(<strong>Price updated<\/strong> )([^<]+)/;
  const prev = Date.parse(html.match(stamp)?.[2]);
  if (!Number.isFinite(prev) || Date.parse(format('long')) < prev) {
    console.warn(article.ticker, 'ignoring out-of-order quote');
    continue;
  }
  html = replaceOnce(html, stamp, '$1' + format('long'), article.ticker + ' date');
  html = replaceOnce(html, /<div class="research-performance" aria-label="Performance since first publish">.*?<\/div><\/div>/,
    () => performanceBlock(article, quote.price, ret), article.ticker + ' prices');
  pages.set(article.articlePath, html);
  const card = new RegExp('(<span data-quote-date="' + article.ticker + '">)[^<]+', 'g');
  for (const path of ['index.html', 'research/index.html']) {
    pages.set(path, replaceOnce(pages.get(path), card, '$1' + format('short'), path + ' ' + article.ticker));
  }
  console.log(article.ticker, format('long'), money(quote.price), ret);
  successes++;
}
if (!successes) throw new Error('No usable quotes. Previous prices retained.');
for (const [path, html] of pages) await writeFile(path, html);
