"""Clean the Kaggle datasets and write the compact profiles the app ships with.

Usage: python3 tools/data/build_profiles.py [.data]
Outputs: src/data/profiles.json, src/data/demand.json, src/data/batu-rain.json
"""
import json
import sys
import urllib.request
from pathlib import Path

import pandas as pd

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else ".data")
OUT = Path(__file__).resolve().parents[2] / "src" / "data"

PROXIES = [
    "Superman Ride",
    "Inverted Coaster",
    "Roller Coaster",
    "Water Ride",
    "Skyway",
    "Haunted House",
    "Oz Theatre",
]
# Dataset hours 09:00-17:00 are shifted to Jatim Park 1 hours 08:30-16:30 (32 slots x 15 min).
DAY_START_MIN = 9 * 60
SLOTS = 32
MAX_WAIT = 240


def slot_of(ts: pd.Series) -> pd.Series:
    minutes = ts.dt.hour * 60 + ts.dt.minute
    return (minutes - DAY_START_MIN) // 15


def waits():
    w = pd.read_csv(
        RAW / "dl" / "waiting_times.csv",
        usecols=["WORK_DATE", "DEB_TIME", "ENTITY_DESCRIPTION_SHORT", "WAIT_TIME_MAX",
                 "GUEST_CARRIED", "ADJUST_CAPACITY", "OPEN_TIME", "DOWNTIME"],
    )
    total = len(w)
    w = w[(w.OPEN_TIME > 0) & (w.WAIT_TIME_MAX <= MAX_WAIT)].copy()
    kept = len(w)
    w["slot"] = slot_of(pd.to_datetime(w.DEB_TIME))
    w = w[(w.slot >= 0) & (w.slot < SLOTS)]

    profiles = {}
    for name in PROXIES:
        r = w[w.ENTITY_DESCRIPTION_SHORT == name]
        g = r.groupby("slot").WAIT_TIME_MAX
        p50 = g.quantile(0.5).reindex(range(SLOTS)).interpolate().bfill().ffill()
        p90 = g.quantile(0.9).reindex(range(SLOTS)).interpolate().bfill().ffill()
        profiles[name] = {
            "p50": [round(float(v), 1) for v in p50],
            "p90": [round(float(v), 1) for v in p90],
            "capacityPer15": round(float(r.ADJUST_CAPACITY.mean()), 1),
            "downtimeShare": round(float((r.DOWNTIME / r.OPEN_TIME).mean()), 4),
            "rows": int(len(r)),
        }

    occ = w.groupby(["WORK_DATE", "slot"]).GUEST_CARRIED.sum().groupby("slot").mean()
    occ = (occ / occ.max()).reindex(range(SLOTS)).fillna(0)
    meta = {"rowsTotal": total, "rowsKept": kept, "dateMin": str(w.WORK_DATE.min()), "dateMax": str(w.WORK_DATE.max())}
    return profiles, [round(float(v), 4) for v in occ], meta


def demand():
    a = pd.read_csv(RAW / "dl" / "attendance.csv")
    a["d"] = pd.to_datetime(a.USAGE_DATE)
    a = a[(a.FACILITY_NAME == "PortAventura World") & (a.attendance > 0)]
    weekday = a[a.d.dt.dayofweek < 5].attendance.mean()
    weekend = a[a.d.dt.dayofweek >= 5].attendance.mean()

    wx = pd.read_csv(RAW / "dl" / "weather_data.csv", usecols=["dt", "rain_1h"])
    wx["t"] = pd.to_datetime(wx.dt, unit="s")
    wx = wx[(wx.t.dt.hour >= 8) & (wx.t.dt.hour < 18)]
    rain = wx.groupby(wx.t.dt.normalize()).rain_1h.sum().rename("rain")
    j = a.set_index(a.d.dt.normalize()).join(rain, how="inner")
    rainy = j[j.rain >= 2].attendance.mean()
    dry = j[j.rain < 2].attendance.mean()
    return {
        "weekendIndex": round(float(weekend / weekday), 3),
        "rainDayEffect": round(float(rainy / dry - 1), 3),
        "rainDays": int((j.rain >= 2).sum()),
        "dryDays": int((j.rain < 2).sum()),
    }


def batu_rain():
    url = (
        "https://archive-api.open-meteo.com/v1/archive?latitude=-7.8804&longitude=112.524"
        "&start_date=2023-01-01&end_date=2025-12-31&hourly=precipitation&timezone=Asia%2FJakarta"
    )
    with urllib.request.urlopen(url, timeout=60) as r:
        h = json.load(r)["hourly"]
    hits, n = [0] * 12, [0] * 12
    for t, p in zip(h["time"], h["precipitation"]):
        hour, month = int(t[11:13]), int(t[5:7]) - 1
        if 8 <= hour <= 16:
            n[month] += 1
            hits[month] += (p or 0) >= 1
    return {
        "source": "Open-Meteo archive, -7.8804, 112.524, 2023-2025, jam 08-16, hujan >= 1 mm/jam",
        "rainyHourShare": [round(hits[i] / n[i], 3) for i in range(12)],
    }


def main():
    profiles, occupancy, meta = waits()
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "profiles.json").write_text(json.dumps({"meta": meta, "rides": profiles}, separators=(",", ":")))
    d = demand()
    d["occupancyCurve"] = occupancy
    (OUT / "demand.json").write_text(json.dumps(d, separators=(",", ":")))
    (OUT / "batu-rain.json").write_text(json.dumps(batu_rain(), separators=(",", ":")))
    print(json.dumps(meta), json.dumps({k: v for k, v in d.items() if k != "occupancyCurve"}))
    for k, v in profiles.items():
        print(f"{k:18} p50 avg {sum(v['p50'])/SLOTS:5.1f}  cap {v['capacityPer15']:6.1f}  down {v['downtimeShare']:.3f}")


if __name__ == "__main__":
    main()
