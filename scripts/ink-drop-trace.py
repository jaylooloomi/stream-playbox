import tempfile
import time


def gpu_sampler(browser, origin):
    """Sample GT 710 WDDM engines without persisting process identifiers."""
    import psutil
    import pywintypes
    import win32pdh as pdh

    cdp = browser.new_browser_cdp_session()
    processes = cdp.send("SystemInfo.getProcessInfo")["processInfo"]
    cdp.detach()
    root = psutil.Process(next(p["id"] for p in processes if p["type"] == "browser"))
    query = pdh.OpenQuery()
    counter = pdh.AddCounter(query, r"\GPU Engine(*)\Utilization Percentage")
    pdh.CollectQueryData(query)
    previous = time.time() * 1000 - origin

    def sample():
        nonlocal previous
        # Recognize new utility processes too. Only keep host totals and
        # totals for this one Chrome tree, on each separate hardware engine.
        owned = {root.pid, *(p.pid for p in root.children(recursive=True))}
        pdh.CollectQueryData(query)
        now = time.time() * 1000 - origin
        try:
            values = pdh.GetFormattedCounterArray(counter, pdh.PDH_FMT_DOUBLE)
        except pywintypes.error as exc:
            # A changing list of GPU contexts can invalidate a PDH interval.
            # Preserve the hole instead of recording a misleading zero.
            if exc.winerror != -1073738822:
                raise
            row = [now, "gpuMissing", previous, exc.winerror]
            previous = now
            return row
        totals = {}
        for name, usage in values.items():
            if usage <= 0 or "_eng_" not in name:
                continue
            engine = name.split("_eng_")[-1]
            if "_engtype_3D" not in engine and "_engtype_Compute" not in engine:
                continue
            bucket = totals.setdefault(engine, [0.0, 0.0])
            bucket[int(name.split("_")[1]) not in owned] += usage
        row = [
            now,
            "gpuLoad",
            previous,
            {k: [round(v, 2) for v in vals] for k, vals in totals.items()},
        ]
        previous = now
        return row

    return sample, lambda: pdh.CloseQuery(query)


def begin(browser, page, details=False):
    session = browser.new_browser_cdp_session()
    streams = []
    session.on("Tracing.tracingComplete", lambda data: streams.append(data["stream"]))
    session.send(
        "Tracing.start",
        {
            "categories": "-*,gpu,blink.user_timing,toplevel"
            if details
            else "-*,gpu,blink.user_timing",
            "transferMode": "ReturnAsStream",
            "options": "record-continuously",
        },
    )
    anchor = page.evaluate("performance.mark('pk-trace-origin').startTime")

    return lambda: read_present(session, page, streams, anchor)


# Keep Chrome's raw trace (which can contain URLs) out of exported evidence.
def read_present(session, page, streams, anchor):
    import ijson

    session.send("Tracing.end")
    deadline = time.monotonic() + 60
    while not streams:
        if time.monotonic() > deadline:
            raise TimeoutError("Chrome did not finish the GPU trace")
        page.wait_for_timeout(100)
    handle = streams[0]
    origin_ms = None
    present = []
    checks = []
    with tempfile.TemporaryFile() as f:
        try:
            while True:
                packet = session.send("IO.read", {"handle": handle, "size": 1048576})
                f.write(packet["data"].encode("utf8"))
                if packet["eof"]:
                    break
        finally:
            session.send("IO.close", {"handle": handle})
        f.seek(0)
        for e in ijson.items(f, "traceEvents.item"):
            if e["name"] == "pk-trace-origin":
                origin_ms = e["ts"] / 1000 - anchor
            elif (
                e["name"] == "ThreadPool_RunTask"
                and e.get("args", {}).get("src_func") == "GetDeviceAndPerformanceInfo"
                and "dur" in e
            ):
                checks.append(
                    (e["ts"] / 1000, e["dur"] / 1000, e.get("tdur", 0) / 1000)
                )
            elif (
                e["name"] == "DXGISwapChainImageBacking::Present" and e.get("ph") == "X"
            ):
                present.append(
                    (e["ts"] / 1000, e["dur"] / 1000, e.get("tdur", 0) / 1000)
                )
    if origin_ms is None or not present:
        raise ValueError("Missing trace anchor or DXGI Present events")
    return [[ts - origin_ms, "present", wall, cpu] for ts, wall, cpu in present] + [
        [ts - origin_ms, "GetDeviceAndPerformanceInfo", wall, cpu]
        for ts, wall, cpu in checks
    ]


def slow_frames(rows):
    """Intersect each actual callback gap with concurrent DXGI intervals.

    The RAF timestamp is a scheduling timestamp. Use the separate entry
    clock for overlap. A match is temporal evidence only, never a verdict.
    """
    from bisect import bisect_left, bisect_right

    first = next(row[0] for row in rows if row[1] == "phase:result")
    end = next(row[0] for row in rows if row[1:3] == ["phase:live", 101])
    presents = [r for r in rows if r[1] == "present"]
    starts = [r[0] for r in presents]
    if not starts or starts[0] > first or starts[-1] < end:
        raise ValueError("DXGI trace does not span the 100 transitions")
    max_present = max(r[2] for r in presents)
    checks = [r for r in rows if r[1] == "GetDeviceAndPerformanceInfo"]
    previous = None
    for frame in rows:
        if frame[1] != "frame":
            continue
        prev, previous = previous, frame
        t, _, raf, callback, phase, number, entry = frame
        if prev is None or not first <= t <= end or max(raf, entry) <= 100:
            continue
        start = prev[0]
        # Include any operation which started before the previous callback.
        left = bisect_left(starts, start - max_present)
        intersections = []
        for ts, _, wall, cpu in presents[left : bisect_right(starts, t)]:
            begin, finish = max(start, ts), min(t, ts + wall)
            if finish > begin:
                intersections.append((finish - begin, ts, wall, cpu, begin, finish))
        longest, ts, wall, cpu, *_ = max(intersections, default=(0, None, None, None))
        total = 0
        cursor = start
        for *_, begin, finish in intersections:
            total += max(0, finish - max(cursor, begin))
            cursor = max(cursor, finish)
        yield [
            t,
            number,
            phase,
            raf,
            entry,
            prev[3],
            callback,
            ts,
            wall,
            cpu,
            round(longest, 3),
            round(total, 3),
            round(
                max(
                    (max(0, min(t, x + w) - max(start, x)) for x, _, w, _ in checks),
                    default=0,
                ),
                3,
            )
            if checks
            else None,
        ]


if __name__ == "__main__":
    import argparse
    import csv
    import json
    from pathlib import Path

    parser = argparse.ArgumentParser(
        description="Summarize --gpu cycle gaps. Never attribute a stall by overlap alone."
    )
    parser.add_argument("timeline", type=Path)
    parser.add_argument("csv", type=Path)
    args = parser.parse_args()
    with args.timeline.open(encoding="utf8") as f:
        events = sorted(json.loads(line) for line in f)
    gaps = list(slow_frames(events))
    with args.csv.open("w", newline="", encoding="utf8") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(
            [
                "entry_ms",
                "round",
                "phase",
                "raf_ms",
                "entry_gap_ms",
                "previous_callback_ms",
                "callback_ms",
                "present_start_ms",
                "present_ms",
                "present_cpu_ms",
                "overlap_ms",
                "total_overlap_ms",
                "device_check_overlap_ms",
            ]
        )
        writer.writerows(gaps)
    print(
        "RAF >100 ms",
        sum(r[3] > 100 for r in gaps),
        "actual entries >100 ms",
        sum(r[4] > 100 for r in gaps),
        "either",
        len(gaps),
    )
