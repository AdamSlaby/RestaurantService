"""Screenshot comparison without PIL (8-bit RGB/RGBA PNGs, as Chrome writes them).

Usage:
  python3 -I png.py diff a.png b.png
      largest channel difference, number of differing values, bounding box
  python3 -I png.py pairs <dir> <before label> <after label>
      for every <before label>-*.png in <dir>, compares it with <after label>-*.png and,
      when <name>.json style dumps exist (from browser.mjs dump()), lists elements whose
      box or computed style differ
  python3 -I png.py crop out.png x0 y0 x1 y1 scale in.png [in2.png ...]
      crops each input, enlarges it, puts them side by side (magenta gap) to look at
"""
import glob, json, os, struct, sys, zlib


def decode(path):
    data = open(path, 'rb').read()
    pos, idat = 8, b''
    while pos < len(data):
        n, kind = struct.unpack('>I4s', data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + n]
        if kind == b'IHDR':
            w, h, _, ctype = struct.unpack('>IIBB', body[:10])
        elif kind == b'IDAT':
            idat += body
        pos += 12 + n
    bpp = {2: 3, 6: 4}[ctype]
    raw, stride, rows, prev = zlib.decompress(idat), w * bpp, [], bytearray(w * bpp)
    i = 0
    for _ in range(h):
        f, line = raw[i], bytearray(raw[i + 1:i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0
            b = prev[x]
            c = prev[x - bpp] if x >= bpp else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line)
        prev = line
    return w, h, bpp, rows


def diff(p1, p2):
    w, h, bpp, a = decode(p1)
    w2, h2, _, b = decode(p2)
    if (w, h) != (w2, h2):
        return f'sizes differ: {w}x{h} against {w2}x{h2}'
    worst, count, xs, ys = 0, 0, [], []
    for y in range(h):
        if a[y] != b[y]:
            for i in range(len(a[y])):
                if a[y][i] != b[y][i]:
                    worst = max(worst, abs(a[y][i] - b[y][i]))
                    count += 1
                    xs.append(i // bpp)
                    ys.append(y)
    if not count:
        return 'identical'
    return f'largest difference {worst}/255 in {count} values, x {min(xs)}-{max(xs)}, y {min(ys)}-{max(ys)}'


def style_diffs(j1, j2):
    lines = []
    for x, z in zip(json.load(open(j1)), json.load(open(j2))):
        styles = {k: (x['style'].get(k), z['style'].get(k)) for k in set(x['style']) | set(z['style'])
                  if x['style'].get(k) != z['style'].get(k)}
        if styles or x['box'] != z['box']:
            box = x['box'] if x['box'] == z['box'] else (x['box'], z['box'])
            lines.append(f"    {x['label']}: {x['tag']} -> {z['tag']}, box {box}, {styles}")
    return lines


def pairs(directory, before, after):
    for p1 in sorted(glob.glob(os.path.join(directory, f'{before}-*.png'))):
        state = os.path.basename(p1)[len(before) + 1:-4]
        p2 = os.path.join(directory, f'{after}-{state}.png')
        if not os.path.exists(p2):
            print(f'{state}: no {after} screenshot')
            continue
        print(f'{state}: {diff(p1, p2)}')
        j1, j2 = p1[:-4] + '.json', p2[:-4] + '.json'
        if os.path.exists(j1) and os.path.exists(j2):
            for line in style_diffs(j1, j2):
                print(line)


def crop(out, x0, y0, x1, y1, k, inputs):
    panels = []
    for p in inputs:
        _, _, bpp, rows = decode(p)
        panels.append([[tuple(rows[y][x * bpp:x * bpp + 3]) for x in range(x0, x1)] for y in range(y0, y1)])
    lines = []
    for y in range(y1 - y0):
        line = []
        for i, panel in enumerate(panels):
            if i:
                line += [(255, 0, 255)] * 4
            for px in panel[y]:
                line += [px] * k
        lines += [line] * k
    raw = b''.join(b'\x00' + bytes(c for px in l for c in px) for l in lines)

    def chunk(t, b):
        return struct.pack('>I', len(b)) + t + b + struct.pack('>I', zlib.crc32(t + b) & 0xffffffff)
    header = struct.pack('>IIBBBBB', len(lines[0]), len(lines), 8, 2, 0, 0, 0)
    open(out, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    command, args = sys.argv[1], sys.argv[2:]
    if command == 'diff':
        print(diff(*args))
    elif command == 'pairs':
        pairs(*args)
    elif command == 'crop':
        crop(args[0], *map(int, args[1:6]), args[6:])
    else:
        sys.exit(__doc__)
