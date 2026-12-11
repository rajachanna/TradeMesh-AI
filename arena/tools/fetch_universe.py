import json, pathlib, urllib.request, datetime, concurrent.futures
pairs={"BTC":"XBTUSD","ETH":"ETHUSD","SOL":"SOLUSD","XRP":"XRPUSD","ADA":"ADAUSD","LINK":"LINKUSD","DOGE":"DOGEUSD","AVAX":"AVAXUSD"}
def get(item):
 k,p=item
 with urllib.request.urlopen("https://api.kraken.com/0/public/OHLC?pair="+p+"&interval=1440",timeout=20) as r:d=json.load(r)
 if d["error"]:raise RuntimeError(d["error"])
 rows=next(v for n,v in d["result"].items() if n!="last")[:-1]
 return k,[[int(x[0]),*[float(x[j]) for j in [1,2,3,4,6]]] for x in rows]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: data=dict(pool.map(get,pairs.items()))
common=sorted(set.intersection(*(set(r[0] for r in v) for v in data.values())))
assert len(common)>=600 and all(b-a==86400 for a,b in zip(common,common[1:]))
common=set(common)
data={k:[r for r in v if r[0] in common] for k,v in data.items()}
out=pathlib.Path(__file__).resolve().parents[1]/"universe.json"
out.write_text(json.dumps({"source":"Kraken public daily OHLC","retrieved_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"markets":data},separators=(",",":")))
print({k:len(v) for k,v in data.items()})
