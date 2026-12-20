import pathlib
src = pathlib.Path("iterations/v8.svg").read_text(encoding="utf-8")

# A: crisp sheen (no blur), no shading blob
a = src.replace(' filter="url(#mahaSheen)"', '')
a = a.replace('<ellipse cx="378" cy="408" rx="102" ry="64" fill="#E4560A" opacity="0.26" transform="rotate(-18 378 408)" filter="url(#mahaSoft)"/>', '')
pathlib.Path("iterations/v9a.svg").write_text(a, encoding="utf-8")

# B: crisp sheen + shading blob (soft)
b = src.replace(' filter="url(#mahaSheen)"', '')
pathlib.Path("iterations/v9b.svg").write_text(b, encoding="utf-8")
