#!/usr/bin/env python3
"""Мінімальний сервер: віддає статику та /api/stats (CPU, RAM, диск, Docker). Лише stdlib."""
import json, os, shutil, subprocess, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
_prev = {}


def cpu_percent():
    with open("/proc/stat") as f:
        v = list(map(int, f.readline().split()[1:]))
    idle, total = v[3] + v[4], sum(v)
    p = _prev.get("cpu")
    _prev["cpu"] = (idle, total)
    if not p or total == p[1]:
        return 0.0
    return round(100 * (1 - (idle - p[0]) / (total - p[1])), 1)


def mem():
    m = {}
    with open("/proc/meminfo") as f:
        for line in f:
            k, v = line.split(":")
            m[k] = int(v.split()[0]) * 1024
    used = m["MemTotal"] - m["MemAvailable"]
    return {"total": m["MemTotal"], "used": used}


def docker():
    try:
        out = subprocess.run(
            ["docker", "ps", "-a", "--format", "{{json .}}"],
            capture_output=True, text=True, timeout=3,
        ).stdout
        return [
            {"name": c["Names"], "image": c["Image"], "status": c["Status"], "state": c["State"]}
            for c in map(json.loads, out.splitlines())
        ]
    except Exception:
        return None


def stats():
    du = shutil.disk_usage("/")
    return {
        "time": int(time.time()),
        "host": os.uname().nodename,
        "load": os.getloadavg(),
        "cpu": cpu_percent(),
        "cpus": os.cpu_count(),
        "mem": mem(),
        "disk": {"total": du.total, "used": du.used},
        "uptime": float(open("/proc/uptime").read().split()[0]),
        "docker": docker(),
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/stats":
            body = json.dumps(stats()).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    # За замовчуванням лише localhost: панель без автентифікації не публікуйте в інтернет.
    host = os.environ.get("HOST", "127.0.0.1")
    print(f"Admin panel: http://{host}:{port}")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
