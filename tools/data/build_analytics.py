"""Build the analytics-layer data files.

Usage: python3 tools/data/build_analytics.py [.data]
Outputs:
  src/analytics/data/rain-2023.json   Open-Meteo ERA5 reanalysis, Batu, daily mm summed over 08-16 (Konteks termodelkan)
  src/analytics/data/proxy-stats.json PortAventura/Tivoli utilization + rain-vs-attendance bins (Proksi eksternal)
"""
import json
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

import pandas as pd

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else ".data")
OUT = Path(__file__).resolve().parents[2] / "src" / "analytics" / "data"
OUT.mkdir(parents=True, exist_ok=True)
PROXIES = ["Superman Ride", "Inverted Coaster", "Roller Coaster", "Water Ride", "Skyway", "Haunted House", "Oz Theatre"]
LAT, LON = -7.8804, 112.524


def rain_2023():
    url = (
        "https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={LAT}&longitude={LON}&start_date=2023-01-01&end_date=2023-12-31"
        "&hourly=precipitation&timezone=Asia%2FJakarta"
    )
    d = json.load(urllib.request.urlopen(url, timeout=60))
    day = defaultdict(float)
    for ts, v in zip(d["hourly"]["time"], d["hourly"]["precipitation"]):
        if 8 <= int(ts[11:13]) <= 16 and v is not None:
            day[ts[:10]] += v
    out = {
        "source": f"Open-Meteo Historical Weather API (ERA5 reanalysis), {LAT}, {LON}, jam 08-16 WIB",
        "class": "Konteks termodelkan",
        "mm": {k: round(v, 1) for k, v in sorted(day.items())},
    }
    (OUT / "rain-2023.json").write_text(json.dumps(out))


def proxy_stats():
    w = pd.read_csv(RAW / "dl" / "waiting_times.csv",
                    usecols=["ENTITY_DESCRIPTION_SHORT", "WAIT_TIME_MAX", "GUEST_CARRIED", "CAPACITY", "OPEN_TIME"])
    w = w[(w.OPEN_TIME > 0) & (w.WAIT_TIME_MAX <= 240) & (w.CAPACITY > 0)]
    util = {}
    for name in PROXIES:
        r = w[w.ENTITY_DESCRIPTION_SHORT == name]
        util[name] = round(float(r.GUEST_CARRIED.sum() / r.CAPACITY.sum()), 3)

    att = pd.read_csv(RAW / "dl" / "attendance.csv", parse_dates=["USAGE_DATE"])
    att = att[att.attendance > 0]
    wx = pd.read_csv(RAW / "dl" / "weather_data.csv", usecols=["dt_iso", "rain_1h", "lat", "lon"])
    lat, lon = float(wx.lat.iloc[0]), float(wx.lon.iloc[0])
    wx["ts"] = pd.to_datetime(wx.dt_iso.str[:19])
    wx = wx[(wx.ts.dt.hour >= 8) & (wx.ts.dt.hour <= 18)]
    daily = wx.groupby(wx.ts.dt.normalize()).rain_1h.sum().rename("rain")
    bins = []
    edges = [(0, 0.1, "0"), (0.1, 2, "0,1–2"), (2, 5, "2–5"), (5, 10, "5–10"), (10, 1e9, "≥10")]
    for fac, g in att.groupby("FACILITY_NAME"):
        g = g.set_index("USAGE_DATE").join(daily, how="inner")
        g["dow"] = g.index.dayofweek
        g["idx"] = g.attendance / g.groupby("dow").attendance.transform("mean")
        for lo, hi, label in edges:
            s = g[(g.rain >= lo) & (g.rain < hi)].idx
            bins.append({"facility": fac, "bin": label, "days": int(len(s)), "index": round(float(s.mean()), 3) if len(s) else None})
    out = {
        "source": "Kaggle ayushtankha/hackathon (PortAventura World, Tivoli Gardens)",
        "class": "Proksi eksternal",
        "utilization": util,
        "rainBins": bins,
        "rainBinsNote": f"Cuaca dataset berada di koordinat {lat:.3f}, {lon:.3f} (Paris), bukan lokasi taman. Indeks = kunjungan / rata-rata hari yang sama dalam seminggu.",
    }
    (OUT / "proxy-stats.json").write_text(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    rain_2023()
    proxy_stats()
