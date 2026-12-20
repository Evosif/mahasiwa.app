"""Render an SVG to PNG via headless Chrome (Playwright)."""
import argparse
import asyncio
import base64
import sys
from pathlib import Path

from playwright.async_api import async_playwright

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def img_tag(svg_path: Path, css: int) -> str:
    b64 = base64.b64encode(svg_path.read_bytes()).decode()
    return (
        f'<img src="data:image/svg+xml;base64,{b64}" '
        f'style="width:{css}px;height:{css}px;display:block">'
    )


async def shot(html: str, out: str, w: int, h: int, scale: float = 1.0) -> None:
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(
            viewport={"width": w, "height": h}, device_scale_factor=scale
        )
        await pg.set_content(html, wait_until="load")
        await pg.wait_for_timeout(150)
        await pg.screenshot(path=out)
        await b.close()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("svg")
    ap.add_argument("out")
    ap.add_argument("--size", type=int, default=1024)
    ap.add_argument("--bg", default="#ffffff")
    ap.add_argument("--pad", type=int, default=0)
    ap.add_argument("--scale", type=float, default=1.0)
    args = ap.parse_args()

    svg = Path(args.svg)
    dim = args.size + 2 * args.pad
    html = (
        "<!doctype html><html><body style=\"margin:0;background:"
        f"{args.bg};width:100vw;height:100vh;display:flex;align-items:center;"
        f"justify-content:center;overflow:hidden\">{img_tag(svg, args.size)}</body></html>"
    )
    asyncio.run(shot(html, args.out, dim, dim, args.scale))


if __name__ == "__main__":
    main()
