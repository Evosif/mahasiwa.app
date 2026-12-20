import re, pathlib
src = pathlib.Path("iterations/v6.svg").read_text(encoding="utf-8")
# variant A: no floor shadow
a = src.replace('<ellipse cx="258" cy="474" rx="126" ry="14" fill="#C25A14" opacity="0.13"/>', '')
pathlib.Path("iterations/v6_debugA.svg").write_text(a, encoding="utf-8")
# variant B: no body shading
b = src.replace('<ellipse cx="360" cy="420" rx="120" ry="70" fill="#E4560A" opacity="0.28" transform="rotate(-12 360 420)" clip-path="url(#mahaBodyClip)"/>', '')
pathlib.Path("iterations/v6_debugB.svg").write_text(b, encoding="utf-8")
