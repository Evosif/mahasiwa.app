"""Render a side-by-side comparison sheet of references and an SVG."""
import argparse
import asyncio
import base64
from pathlib import Path

from playwright.async_api import async_playwright

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def data_uri(p: Path) -> str:
    mime = {
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
    }[p.suffix.lower()]
    return f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--svg", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--refs", nargs="*", default=[])
    args = ap.parse_args()

    cells = []
    for r in args.refs:
        cells.append(
            f'<div class="cell"><img src="{data_uri(Path(r))}"></div>'
        )
    cells.append(
        f'<div class="cell new"><img src="{data_uri(Path(args.svg))}"></div>'
    )
    html = """<!doctype html><html><head><style>
    *{box-sizing:border-box} body{margin:0;background:#f3f4f6;font-family:sans-serif}
    .row{display:flex;gap:0}
    .cell{width:520px;height:560px;display:flex;align-items:center;justify-content:center;padding:14px;background:#fff;border-right:1px solid #e5e7eb}
    .cell img{max-width:100%;max-height:100%;object-fit:contain;display:block}
    .cell.new{background:#fafafa}
    </style></head><body><div class="row">""" + "".join(cells) + "</div></body></html>"

    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={"width": 520 * len(cells), "height": 560})
        await pg.set_content(html, wait_until="load")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=args.out)
        await b.close()


asyncio.run(main())
