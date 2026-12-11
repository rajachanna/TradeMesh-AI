# TradeMesh Arena — autonomous strategy competition

[**Original interactive arena**](https://rajachanna.github.io/TradeMesh-AI/competition.html) · [TradeMesh AI source](https://github.com/rajachanna/TradeMesh-AI)

![Actual BTC paper replay dashboard](dashboard.png)

## Experiment

Three independent paper accounts start at USD 10,000, each receiving the same completed hourly public Kraken candles. Select BTC/USD, ETH/USD or SOL/USD. The included immutable snapshot has 720 completed candles per symbol; 120 warm up the engine, 600 are replayed. Dates are embedded in market.json. The last in-progress exchange candle is discarded at collection.

- Neural Edge: online logistic regression with five features (bias, one-bar and six-bar returns, distance from mean, EMA spread). The model updates only after the outcome of the previous feature vector is known. Estimated probabilities are uncalibrated; this is not an LLM.
- Momentum X: EMA 8/26 trend-following control.
- Reversion Lab: 20-bar price z-score mean-reversion control.
- Each account is independent, long-only, unleveraged, and starts flat. Decisions are made at candle close, simulated fills happen at the next candle open. Entry allocation is 65% of prior marked equity, limited by available cash. Fees are 0.10% and adverse slippage is 0.04% per fill.
- Close-based 4.5% stop and 12% drawdown halt are decision triggers, not guaranteed execution limits. A gap or next-bar fill can exceed them.
- Equity is cash plus marked position. Open positions at the end are marked, not forcibly liquidated. Price-only benchmark excludes execution costs. Realized P&L includes fees on both entry and exit.

Every signal, fill and risk halt is inspectable. Export the audit JSON for verification. Replay speed and asset selection do not change the strategy. The snapshot was not chosen for profitable results; all three strategies lost money on the included complete BTC replay, despite doing better than the price-only reference.

## Run

From the repository root:

    python3 -m http.server 8070 --bind 127.0.0.1 --directory arena

Open http://127.0.0.1:8070/. Use Run arena, Step, End, Reset and the market tabs. No account, API key or trading permissions required.

    node --test arena/tests/engine.test.mjs

To intentionally replace the snapshot with newly retrieved completed candles (changes the experiment):

    python3 arena/tools/fetch_market.py

Source: https://api.kraken.com/0/public/OHLC (public market data). Fixed snapshot is historical, not streaming live quotes. The fetcher makes no private or order API calls.

## Limitations

Educational research prototype. No live money, leverage, exchange routing, external Grok/GPT/Claude API, production execution or independently validated alpha. One short historical window cannot establish profitability. Simplified fees and slippage are assumptions; spread, liquidity, partial fills, market impact and network latency are not modeled. Strategy parameters are illustrative, not optimized or investment recommendations. The arena is separate from the original TradeMesh FastAPI webhook prototype, which is unchanged.

**Contact:** [NextGen Tech Solutions](https://nextgentechdev.com) · [Telegram @Mukhtiarali_99](https://t.me/Mukhtiarali_99)

## Elite desk: Regime Sentinel

Open `desk.html` or the site root. Daily BTC/USD, fixed EMA 20/60 regime (long/short), 50% initial synthetic notional, next-open fills, 0.10% fee and 0.04% adverse slippage per fill, 0.03% daily short carry. 480 warmup days, 240 fixed chronological evaluation days; no parameter sweep or genuinely blinded future test. Close-based 20% halt trigger is not a guaranteed loss bound. No margin engine or liquidation simulator. Ending equity marks the open short; closed trades alone lost $649.07. Open net P&L $1,744.57, total marked equity $11,095.49, max drawdown 9.98%, 9 fills and 1 of 4 closed trades profitable. Price-only benchmark −36.81%. Earlier 3-agent losses remain at competition.html. The result is historical and cannot establish live profitability.

Run all tests: `node --test arena/tests/*.test.mjs`. Refresh daily data intentionally with `python3 arena/tools/fetch_daily.py` (changes experiment).

## Nexus Quant — multi-asset portfolio command center

[Launch Nexus](https://rajachanna.github.io/TradeMesh-AI/) · [Elite single-market desk](https://rajachanna.github.io/TradeMesh-AI/desk.html) · [Original arena](https://rajachanna.github.io/TradeMesh-AI/competition.html)

![Nexus dashboard](nexus-dashboard.png)

Fixed-rule synthetic long/short portfolio across BTC, ETH, SOL, XRP, ADA, LINK, DOGE and AVAX USD markets. Eight aligned Kraken daily OHLC series, 720 completed candles each; the last 240 days are evaluated after a fixed 480-day pre-evaluation period. Direction uses an EMA(20) initialized on the last 20 closes versus EMA(60) initialized on the last 60 closes. Weekly next-open rebalancing targets 100% gross notional with inverse 20-day annualized volatility weighting. Actual gross can drift. Fee 0.10%, adverse slippage 0.04% per fill, assumed short carry 0.03% daily. A close-based 20% drawdown halt schedules liquidation at the next bar open (sub-dollar residual rebalance orders are ignored). No exchange margin or liquidation model.

Apr 15–Dec 11 2026 UTC evaluation: $10,000 → $14,595.83 marked equity (+45.96%), price-only equal-weight benchmark −38.28%, 19.41% maximum close-marked drawdown, 1.54 annualized daily Sharpe (zero risk-free rate), 276 simulated fills, $481.70 total fee and short carry (slippage is embedded in fills). Ending positions are marked, not liquidated. No parameter sweep for this configuration, but this is an already-known historical sample, not a blinded forward test or verified live performance. All eight symbols were selected as a research universe, without a historical listing/delisting survivorship study. Costs are hypothetical. No LLM is connected and no real trades are sent.

Refresh dataset intentionally with `python3 arena/tools/fetch_universe.py`; this changes the evaluation. Run `node --test arena/tests/*.test.mjs`.

## ATLAS comparative research terminal

ATLAS pairs the existing Nexus weekly directional portfolio with a causal adaptive ensemble. Features use only completed bars: trend, 20-day momentum, mean reversion and per-market online logistic regression. Scores are bounded heuristic signals, not calibrated probabilities. The ensemble updates expert weights via exponentially decayed log loss after the next price outcome becomes known. Three-day rebalances use inverse-volatility scaled signals and a heuristic 35% volatility scaling parameter (not a guaranteed realized volatility target), capped at 100% target gross exposure. Actual exposure can drift. Fees and adverse fills are modeled as in Nexus, with assumed daily short carry. The 20% close-based halt can be exceeded. No margin engine or liquidation simulation.

Same chronological evaluation Apr 15–Dec 11 2026 UTC, 240 bars: Nexus +45.96%, $14,595.83, 19.41% max drawdown, 276 fills; Atlas −11.30%, $8,870.06, 16.66% max drawdown, 638 fills, $310.80 fees plus short carry. Price-only benchmark −38.28%. The Atlas alternative was not tuned to beat Nexus. Four overlapping start-date sensitivity runs are shown; all lost money. They are not independent holdouts or a blind future evaluation. Marked equity includes open positions. Asset attribution includes all transaction cash flows and marked inventory. Uniform shock test is instantaneous net exposure times price change, not a probabilistic forecast. Graph edges are Pearson correlations of 30 daily log returns with absolute correlation at least 0.45. The 5% historical tail mean is the arithmetic mean of the worst ceil(5% of available daily portfolio returns); it is descriptive, not a calibrated future expected shortfall. No external LLM, no exchange orders, no guaranteed or verified live returns.

Run locally from repo root: `python3 -m http.server 8073 --bind 127.0.0.1 --directory arena`. Test all engines: `node --test arena/tests/*.test.mjs`.
