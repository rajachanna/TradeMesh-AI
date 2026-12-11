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
