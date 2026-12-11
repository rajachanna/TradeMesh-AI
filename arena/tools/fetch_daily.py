import json, urllib.request, pathlib, datetime
url="https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440"
with urllib.request.urlopen(url,timeout=20) as r: obj=json.load(r)
if obj["error"]:raise RuntimeError(obj["error"])
rows=next(v for k,v in obj["result"].items() if k!="last")
rows=[[int(row[0]),*[float(row[i]) for i in (1,2,3,4,6)]] for row in rows[:-1]]
assert len(rows)==720
out=pathlib.Path(__file__).resolve().parents[1]/"daily.json"
out.write_text(json.dumps({"source":"Kraken public daily OHLC","retrieved_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"interval":86400,"rows":rows},separators=(",",":")))
print("720 completed daily candles; fixed chronological evaluation begins at index 480")
