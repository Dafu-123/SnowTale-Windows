#!/usr/bin/env python3
"""Generate SnowTale Windows icons (snowflake) as PNG files, dependency-free.

Produces:
  - build/icon.png       512x512 app icon (electron-builder converts to .ico)
  - renderer/assets/tray.png   32x32 white snowflake (tray icon)
  - renderer/assets/tray@2x.png 64x64 white snowflake (tray icon, hi-dpi)
"""
import math
import struct
import zlib
import os

# ---------------------------------------------------------------- geometry

def snowflake_segments(size, center):
    """Return list of (x1,y1,x2,y2) line segments forming a 6-arm snowflake."""
    cx, cy = center
    R = size * 0.46          # arm length
    segs = []
    for k in range(6):
        ang = math.radians(k * 60)
        dx, dy = math.cos(ang), math.sin(ang)
        # main arm
        x1, y1 = cx + dx * R * 0.06, cy + dy * R * 0.06
        x2, y2 = cx + dx * R, cy + dy * R
        segs.append((x1, y1, x2, y2))
        # two sub-branches per arm
        for frac, sgn in ((0.52, 1), (0.52, -1), (0.80, 1), (0.80, -1)):
            bx, by = cx + dx * R * frac, cy + dy * R * frac
            bang = ang + sgn * math.radians(58)
            bl = R * 0.24
            segs.append((bx, by, bx + math.cos(bang) * bl, by + math.sin(bang) * bl))
    # small center hexagon outline (a few short segments)
    for k in range(6):
        a1 = math.radians(k * 60 + 30)
        a2 = math.radians((k + 1) * 60 + 30)
        r = R * 0.07
        segs.append((cx + math.cos(a1) * r, cy + math.sin(a1) * r,
                     cx + math.cos(a2) * r, cy + math.sin(a2) * r))
    return segs

def dist_to_seg(px, py, x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    L2 = dx * dx + dy * dy
    if L2 == 0:
        return math.hypot(px - x1, py - y1)
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / L2))
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))

# ---------------------------------------------------------------- png writer

def write_png(path, width, height, rgba):
    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xffffffff)
    raw = b""
    stride = width * 4
    for y in range(height):
        raw += b"\x00" + bytes(rgba[y * stride:(y + 1) * stride])
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(raw, 9))
           + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(png)

# ---------------------------------------------------------------- render

def render(size, path, stroke, color, glow):
    segs = snowflake_segments(size, (size / 2.0, size / 2.0))
    half = stroke / 2.0
    rgba = bytearray(size * size * 4)
    for y in range(size):
        for x in range(size):
            d = min(dist_to_seg(x + 0.5, y + 0.5, *s) for s in segs)
            if d <= half + 1.0:
                a = 1.0 if d <= half else (half + 1.0 - d)  # 1px AA edge
                if d <= half and glow:
                    a = 1.0
                a = max(0.0, min(1.0, a))
                i = (y * size + x) * 4
                rgba[i] = color[0]
                rgba[i + 1] = color[1]
                rgba[i + 2] = color[2]
                rgba[i + 3] = int(round(a * 255))
    write_png(path, size, size, bytes(rgba))
    print("wrote", path, os.path.getsize(path), "bytes")

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(here)
    # App icon: white snowflake on transparent, with a soft blue radial tint near center
    # (keep transparent so the OS/electron-builder rounds/backgrounds it appropriately)
    render(512, os.path.join(root, "build", "icon.png"),
           stroke=26, color=(245, 249, 255), glow=False)
    render(32, os.path.join(root, "renderer", "assets", "tray.png"),
           stroke=3.2, color=(255, 255, 255), glow=True)
    render(64, os.path.join(root, "renderer", "assets", "tray@2x.png"),
           stroke=6.4, color=(255, 255, 255), glow=True)
