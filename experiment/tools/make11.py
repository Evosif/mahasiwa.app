import pathlib
src = pathlib.Path("iterations/v11.svg").read_text(encoding="utf-8")

# c1: slightly thicker right arm, start further inside body, lower cap
c1 = src.replace(
 '<path d="M 334,320 C 368,328 396,316 414,290" fill="none" stroke="url(#mahaBody)" stroke-width="58" stroke-linecap="round"/>',
 '<path d="M 320,318 C 362,334 398,320 418,290" fill="none" stroke="url(#mahaBody)" stroke-width="62" stroke-linecap="round"/>'
)
pathlib.Path("iterations/v11_c1.svg").write_text(c1, encoding="utf-8")

# c2: right arm higher, sweeping up like a happy wave
c2 = src.replace(
 '<path d="M 334,320 C 368,328 396,316 414,290" fill="none" stroke="url(#mahaBody)" stroke-width="58" stroke-linecap="round"/>',
 '<path d="M 326,314 C 364,330 400,322 422,284" fill="none" stroke="url(#mahaBody)" stroke-width="60" stroke-linecap="round"/>'
)
pathlib.Path("iterations/v11_c2.svg").write_text(c2, encoding="utf-8")
