"""Fetch public completed hourly candles; no credentials, no orders."""
import json, urllib.request, time, pathlib, datetime
out=pathlib.Path(__file__).resolve().parents[1]/"market.json"
pairs={"BTC":"XBTUSD","ETH":"ETHUSD","SOL":"SOLUSD"}
data={}
for name,pair in pairs.items():
    url=f"https://api.kraken.com/0/public/OHLC?pair={pair}&interval=60"
    with urllib.request.urlopen(url,timeout=20) as r: obj=json.load(r)
    if obj["error"]: raise RuntimeError(obj["error"])
    rows=next(v for k,v in obj["result"].items() if k!="last")
    # Kraken's final entry is still in progress; discard it.
    data[name]=[[int(row[0]),*[float(row[i]) for i in (1,2,3,4,6)]] for row in rows[:-1]]
    if len(data[name])<200: raise RuntimeError("Insufficient candles")
payload={"source":"Kraken public OHLC API","interval_seconds":3600,"retrieved_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"columns":["unix_seconds","open","high","low","close","volume"],"markets":data}
out.write_text(json.dumps(payload,separators=(",",":")))
print({k:(len(v),v[0][0],v[-1][0]) for k,v in data.items()})
