import pathlib
src = pathlib.Path("maha.svg").read_text(encoding="utf-8")

# V1: clean flat, tanpa blob shading
v1 = src.replace(
'''    <!-- shading flat + perut krem -->
    <g clip-path="url(#mahaBodyClip)">
      <ellipse cx="378" cy="408" rx="102" ry="64" fill="#F07E10" transform="rotate(-18 378 408)"/>
      <path d="M 178,444 C 173,398 203,362 252,362 C 303,362 337,398 334,444 Z" fill="#FFEBC4"/>
    </g>''',
'''    <!-- perut krem -->
    <g clip-path="url(#mahaBodyClip)">
      <path d="M 178,444 C 173,398 203,362 252,362 C 303,362 337,398 334,444 Z" fill="#FFEBC4"/>
    </g>'''
)
pathlib.Path("iterations/flatV1.svg").write_text(v1, encoding="utf-8")

# V2: clean flat + anggota belakang (tangan kanan & kaki) sedikit lebih gelap ala ref2
v2 = v1.replace(
'<path d="M 326,314 C 364,330 400,322 422,284" fill="none" stroke="#FF9A1F" stroke-width="60" stroke-linecap="round"/>',
'<path d="M 326,314 C 364,330 400,322 422,284" fill="none" stroke="#F58A12" stroke-width="60" stroke-linecap="round"/>'
).replace(
'<ellipse cx="200" cy="452" rx="39" ry="26" fill="#FF9A1F" transform="rotate(-8 200 452)"/>',
'<ellipse cx="200" cy="452" rx="39" ry="26" fill="#F58A12" transform="rotate(-8 200 452)"/>'
).replace(
'<ellipse cx="313" cy="447" rx="38" ry="26" fill="#FF9A1F" transform="rotate(11 313 447)"/>',
'<ellipse cx="313" cy="447" rx="38" ry="26" fill="#F58A12" transform="rotate(11 313 447)"/>'
)
pathlib.Path("iterations/flatV2.svg").write_text(v2, encoding="utf-8")
