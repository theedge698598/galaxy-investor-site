#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const args = new Map(process.argv.slice(2).map(arg => {
  const [key, ...rest] = arg.replace(/^--/, '').split('=');
  return [key, rest.join('=') || 'true'];
}));

const source = (args.get('source') || process.env.PORTFOLIO_OS_SOURCE || 'http://127.0.0.1:5175').replace(/\/$/, '');
const output = args.get('output') || 'portfolio/index.html';
const timezone = args.get('timezone') || 'America/Toronto';
const scope = String(args.get('scope') || process.env.PORTFOLIO_SCOPE || 'stocks').toLowerCase();

function asNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : Number(value) || 0;
}

function pct(value, digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${(n * 100).toFixed(digits)}%`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function quoteSymbol(holding) {
  return String(holding['Yahoo Symbol'] || holding.Ticker || '').trim().toUpperCase();
}

function saleQuoteSymbol(ticker) {
  return String(ticker || '').trim().toUpperCase().replace(/\.B\.TO$/, '-B.TO');
}

function isCash(holding) {
  return ['CAD','CASH','CASH-CAD'].includes(tickerText(holding)) || quoteSymbol(holding) === 'CAD';
}

const directCryptoSymbols = new Set(['BTC', 'BITCOIN', 'ETH', 'ETHEREUM', 'SOL', 'USDC', 'USDT', 'DAI', 'DOGE', 'ADA', 'AVAX', 'MATIC', 'POL', 'LINK', 'XRP', 'BNB']);

function rowText(row, field) {
  return String(row?.[field] || '').trim();
}

function lowerRow(row, field) {
  return rowText(row, field).toLowerCase();
}

function tickerText(row) {
  return String(row?.Ticker || row?.ticker || '').trim().toUpperCase();
}

function looksLikeCryptoSecurity(row) {
  if (['wallet', 'exchange'].includes(lowerRow(row, 'sourceKind'))) return false;
  if (row?.chain || row?.walletAddress || row?.contractAddress) return false;
  if (['stock', 'etf', 'fund'].includes(lowerRow(row, 'assetKind'))) return true;
  const combined = `${row?.Ticker || row?.ticker || ''} ${row?.Name || ''} ${row?.['Yahoo Symbol'] || ''} ${row?.Theme || row?.theme || ''} ${row?.['Asset Class'] || row?.assetClass || ''}`.toLowerCase();
  return /\betf\b|\bfund\b|\btrust\b|\bequity\b|\bstock\b|\bshares?\b|\bsecurity\b/.test(combined);
}

function isDirectCryptoRow(row) {
  if (['wallet', 'exchange'].includes(lowerRow(row, 'sourceKind'))) return true;
  if (row?.chain || row?.walletAddress || row?.contractAddress) return true;
  if (looksLikeCryptoSecurity(row)) return false;
  if (lowerRow(row, 'assetKind') === 'crypto' || lowerRow(row, 'exposureKind') === 'crypto' || lowerRow(row, 'Asset Class') === 'crypto' || lowerRow(row, 'assetClass') === 'crypto') return true;
  if (String(row?.['Yahoo Symbol'] || '').toUpperCase().startsWith('CRYPTO:')) return true;
  return directCryptoSymbols.has(tickerText(row));
}

function filterPortfolioByScope(portfolio) {
  if (scope === 'combined') return portfolio;
  if (!['stocks', 'stock'].includes(scope)) throw new Error(`Unsupported portfolio scope: ${scope}`);
  const holdings = (portfolio.holdings || []).filter(holding => isCash(holding) || !isDirectCryptoRow(holding));
  const tickers = new Set(holdings.map(tickerText));
  const keepTicker = value => tickers.has(String(value || '').trim().toUpperCase());
  const transactions = (portfolio.transactions || []).filter(tx => keepTicker(tx.ticker) || !isDirectCryptoRow(tx));
  const saleInScope = sale => {
    if (keepTicker(sale.Ticker)) return true;
    const saleTicker = String(sale.Ticker || '').trim().toUpperCase();
    const saleDate = String(sale['Sale Date'] || '').slice(0, 10);
    const saleShares = asNumber(sale['Shares Sold']);
    const tx = (portfolio.transactions || []).find(item => String(item.ticker || '').trim().toUpperCase() === saleTicker
      && String(item.date || '').slice(0, 10) === saleDate
      && String(item.action || '').toLowerCase() === 'sell'
      && (!saleShares || asNumber(item.shares) === saleShares));
    return tx ? !isDirectCryptoRow(tx) : true;
  };
  return {
    ...portfolio,
    holdings,
    transactions,
    salesLog: (portfolio.salesLog || []).filter(saleInScope),
    activities: (portfolio.activities || []).filter(row => !row.ticker || keepTicker(row.ticker) || !isDirectCryptoRow(row)),
    theses: (portfolio.theses || []).filter(row => keepTicker(row.ticker)),
    decisionRecords: (portfolio.decisionRecords || []).filter(row => !row.ticker || keepTicker(row.ticker) || !isDirectCryptoRow(row))
  };
}

function eventDate(value) {
  const text = String(value || '').slice(0, 10);
  const time = new Date(`${text}T00:00:00`).getTime();
  return Number.isFinite(time) ? text : null;
}

function portfolioStartDate(portfolio) {
  return [
    ...(portfolio.activities || []).map(activity => eventDate(activity.date)),
    ...(portfolio.transactions || []).map(transaction => eventDate(transaction.date))
  ].filter(Boolean).sort()[0] || null;
}

function saleBenchmarkStartDates(portfolio) {
  return [...new Set((portfolio.salesLog || [])
    .map(sale => String(sale['Sale Date'] || '').slice(0, 10))
    .filter(value => /^\d{4}-\d{2}-\d{2}$/.test(value)))]
    .sort()
    .slice(0, 80);
}

function livePriceSymbols(portfolio) {
  return [...new Set([
    ...(portfolio.holdings || []).filter(h => !isCash(h)).map(quoteSymbol),
    ...(portfolio.salesLog || []).map(sale => saleQuoteSymbol(sale.Ticker))
  ])].filter(Boolean);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const type = response.headers.get('content-type') || '';
  if (!type.includes('json')) {
    const text = await response.text();
    throw new Error(`Expected JSON from ${url}, received ${type || 'unknown'}: ${text.slice(0, 80)}`);
  }
  return response.json();
}

async function loadPortfolio() {
  const candidates = [
    `${source}/src/data/portfolio.json`,
    `${source}/data/portfolio.json`,
    `${source}/portfolio.json`
  ];
  let lastError;
  for (const url of candidates) {
    try {
      return await fetchJson(url);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Could not load Portfolio OS portfolio JSON');
}

async function loadPrices(portfolio) {
  const symbols = livePriceSymbols(portfolio);
  if (!symbols.length) return null;
  const startDate = portfolioStartDate(portfolio);
  const benchmarkStarts = saleBenchmarkStartDates(portfolio);
  const params = new URLSearchParams({ symbols: symbols.join(',') });
  if (startDate) params.set('benchmarkStart', startDate);
  if (benchmarkStarts.length) params.set('benchmarkStarts', benchmarkStarts.join(','));
  try {
    return await fetchJson(`${source}/_api/prices?${params}`);
  } catch (error) {
    console.warn(`Live pricing unavailable; using Portfolio OS snapshot values. ${error.message}`);
    return null;
  }
}

function deriveModel(portfolio, priceData) {
  const liveHoldings = (portfolio.holdings || []).map(holding => {
    const symbol = quoteSymbol(holding);
    const quote = priceData?.quotes?.[symbol];
    const shares = asNumber(holding.Shares);
    if (isCash(holding) || !quote?.priceCad) return { ...holding };
    return { ...holding, 'Current Value CAD': shares * quote.priceCad };
  });

  const totalValue = liveHoldings.reduce((sum, h) => sum + asNumber(h['Current Value CAD']), 0);
  const holdings = liveHoldings.map(h => ({ ...h, 'Portfolio Weight %': totalValue ? asNumber(h['Current Value CAD']) / totalValue : 0 }));
  return { holdings };
}

// Use editorial copy only. Private notes, transactions and balances never enter the markup.
const context = {
  GLXY: ['Galaxy Digital', 'Financial infrastructure', 'Galaxy combines a digital asset business with the Helios data center. Watch the cost and timing of bringing new capacity online.'],
  SN: ['SharkNinja', 'Consumer products', 'New kitchen and home products can bring in repeat customers. Watch how much discounting it takes to keep sales growing.'],
  CRCL: ['Circle Internet Group', 'Financial infrastructure', 'USDC adoption can expand the reserves that earn income for Circle. Falling interest rates or rising distribution costs can offset that growth.'],
  TSLA: ['Tesla', 'Mobility and robotics', 'Vehicle margins fund the broader opportunity in energy storage and autonomy. Track cash generation alongside new product milestones.'],
  BHYP: ['Bitwise Hyperliquid ETF', 'Digital asset funds', 'The fund provides exposure to HYPE. Trading activity on Hyperliquid and how value accrues to the token are separate questions.'],
  'HOOD.TO': ['Robinhood CDR', 'Financial infrastructure', 'Robinhood can grow as customers bring more assets onto its platform. Trading revenue can shrink quickly when markets quiet down.'],
  'SOLX.B.TO': ['CI Galaxy Solana ETF', 'Digital asset funds', 'The fund provides exposure to SOL. Watch whether network use persists when speculative trading slows.'],
  'AMZN.TO': ['Amazon CDR', 'Technology platforms', 'AWS can benefit from demand for computing capacity. Compare growth in operating income with the cost of new data centers.'],
  'GOOG.TO': ['Alphabet CDR', 'Technology platforms', 'Search and cloud services give Alphabet distribution for AI products. Watch the cost of answering a query and the advertising revenue it generates.'],
  'BTCX.B.TO': ['CI Galaxy Bitcoin ETF', 'Digital asset funds', 'This fund provides bitcoin exposure through a listed security. Price swings can change the portfolio weight even without a trade.'],
  KOID: ['KraneShares Global Humanoid Robotics and Physical AI Index ETF', 'Mobility and robotics', 'The fund spreads exposure across companies developing robots and their components. Watch for repeat commercial orders after pilot projects.'],
  'HELP.TO': ['Helus Pharma', 'Health care', 'Clinical results and funding needs can change the outlook quickly. Track the next trial milestone alongside the available cash runway.'],
  GLXU: ['T-REX 2X Long Galaxy Digital ETF', 'Financial infrastructure', 'The fund targets twice the daily move in GLXY before fees and expenses. Daily resets mean longer holding periods can produce very different results.'],
  'TECH.TO': ['Evolve FANGMA Index ETF', 'Technology platforms', 'This fund overlaps with individual technology holdings, including Amazon and Alphabet. The combined exposure matters when large technology stocks move together.'],
  FIGR: ['Figure Technology Solutions', 'Financial infrastructure', 'Figure uses blockchain infrastructure in lending. Watch loan volumes, credit performance and demand from buyers of those loans.'],
  UBER: ['Uber', 'Mobility and robotics', 'More trips can improve driver utilization and reduce rider wait times. Watch how incentives and insurance affect profit per trip.'],
  CAD: ['Cash', 'Cash', 'Cash leaves room to add to existing positions or invest in a new idea. It also reduces participation when markets rise.']
};
const dateLabel = date => new Date(date + 'T12:00:00Z').toLocaleDateString('en-US',
  {timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric'});
async function snapshot() {
  if (args.has('snapshot')) {
    const rows = JSON.parse(await fs.readFile(args.get('snapshot'), 'utf8'));
    return { date: args.get('as-of'), rows: rows.map(([ticker,, percent]) => ({ticker, weight: percent / 100})) };
  }
  const portfolio = filterPortfolioByScope(await loadPortfolio());
  const quoteData = await loadPrices(portfolio);
  if (!quoteData?.asOf || portfolio.holdings.some(h => !isCash(h) && h.Shares > 0 && !quoteData.quotes?.[quoteSymbol(h)]?.priceCad)) {
    throw new Error('Cannot verify a complete quote set. Keep the previous snapshot or provide dated weights.');
  }
  const model = deriveModel(portfolio, quoteData);
  const date = new Date(quoteData.asOf).toLocaleDateString('en-CA', {timeZone: timezone});
  return { date, rows: model.holdings.filter(h => h['Current Value CAD'] > 0).map(h => ({
    ticker: isCash(h) ? 'CAD' : tickerText(h), weight: h['Portfolio Weight %']
  })) };
}
const {date, rows} = await snapshot();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0,10) !== date) throw Error('Specify --as-of=YYYY-MM-DD');
const sum = list => list.reduce((acc, row) => acc + row.weight, 0);
if (!rows.length || rows.some(r => !/^[A-Z0-9.-]{1,18}$/.test(r.ticker) || !(r.weight > 0 && r.weight <= 1)) ||
    Math.abs(sum(rows) - 1) > 0.005 || new Set(rows.map(r => r.ticker)).size !== rows.length) throw Error('Invalid portfolio weights or tickers');
rows.sort((a,b) => b.weight - a.weight);
const positions = rows.filter(r => r.ticker !== 'CAD');
const cash = rows.find(r => r.ticker === 'CAD')?.weight || 0;
const top = positions[0];
if (!top) throw Error('Missing positions');
const groups = new Map();
for (const row of rows) {
  const [name, group, note] = context[row.ticker] || [row.ticker, 'Other', ''];
  Object.assign(row, {name, group, note});
  groups.set(group, (groups.get(group) || 0) + row.weight);
}
const allocation = [...groups].sort((a,b) => b[1]-a[1]).map(([label,weight]) =>
  `<div class="alloc-card"><span>${label}</span><strong>${pct(weight)}</strong><div class="alloc-bar"><i style="width:${pct(weight)}"></i></div></div>`).join('\n');
const cards = rows.map(r => `<article class="holding-card"><div class="holding-top"><div><span class="ticker">${escapeHtml(r.ticker)}</span><h3>${escapeHtml(r.name)}</h3></div><strong>${pct(r.weight)}</strong></div><div class="holding-tags">${r.group}</div><p>${escapeHtml(r.note)}</p></article>`).join('\n');
const body = `<section class="portfolio-hero"><div class="shell hero-grid"><div class="hero-copy"><span class="kicker">Portfolio snapshot · ${dateLabel(date)}</span><h1>Current portfolio.</h1><p class="lead">Our ${positions.length} listed positions and cash, ranked by their share of the portfolio. Each holding includes a short note on what we’re watching.</p></div>
<aside class="snapshot-card"><span class="kicker">Largest position · ${top.ticker}</span><div class="big-return">${pct(top.weight)}</div><p>${escapeHtml(top.name)}</p></aside></div></section>
<section class="summary-strip"><div><span>Listed positions</span><strong>${positions.length}</strong></div><div><span>Top three positions</span><strong>${pct(sum(positions.slice(0,3)))}</strong></div><div><span>Invested</span><strong>${pct(1-cash)}</strong></div><div><span>Cash</span><strong>${pct(cash)}</strong></div></section>
<div class="shell method-note"><a href="/portfolio/archive/">View portfolio archive</a><p>Weights use the latest available prices for ${dateLabel(date)}, converted to Canadian dollars. Cash is an estimate. We round each weight separately, so totals may differ slightly from 100%. ${scope === 'combined' ? '' : 'Listed crypto funds are included. Direct wallet and exchange balances are excluded.'}</p></div>
<section class="alloc-section"><div class="shell"><div class="section-head"><span class="kicker">Allocation</span><div><h2>Where the money is invested.</h2><p>We group each position by its main investment theme. The bars show the amount invested as a percentage of the portfolio.</p></div></div><div class="alloc-grid"><div class="alloc-stack">${allocation}</div>
<aside class="asset-box"><span class="kicker">Concentration</span><h3>What the weights miss</h3><p>${rows.some(r=>r.ticker==='GLXU') ? 'GLXY and GLXU both depend on Galaxy Digital. GLXU targets twice the daily price move, so its portfolio weight understates the size of the daily risk.' : 'Funds can hold the same companies as individual positions. Overlapping holdings can magnify market moves.'}</p><p><a href="/research/thesis/">Read the investment philosophy</a></p></aside></div></div></section>
<section class="holdings-section"><div class="shell"><div class="holdings-head"><span class="kicker">Holdings</span><h2>Position by position.</h2></div><div class="holdings-grid">${cards}</div></div></section>`;
const template = await fs.readFile('portfolio/index.html', 'utf8');
const region = /<section class="portfolio-hero">[\s\S]*?(?=<section class="disclosure">)/;
if (!region.test(template)) throw Error('Portfolio template missing');
await fs.mkdir(path.dirname(output), {recursive:true});
await fs.writeFile(output, template.replace(region, () => body));
console.log('Updated', output, date, positions.length, 'positions');
