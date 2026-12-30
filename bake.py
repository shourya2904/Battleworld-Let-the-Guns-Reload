"""Render poster and animation assets locally with Playwright and Chromium."""
import base64
import shutil
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with tempfile.TemporaryDirectory(dir=root) as folder, sync_playwright() as pw:
    js = Path(folder) / "bake.js"
    subprocess.run(
        [str(root / "node_modules/.bin/esbuild"), "src/bake.js", "--bundle", f"--outfile={js}"],
        cwd=root, check=True,
    )
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 1170, "height": 1100})
    page.set_content('<canvas id="hero"></canvas>')
    page.add_script_tag(path=js)
    for pose in ["poster", 0, 1, 2, 3, "gun"]:
        for index in range(4):
            data = page.evaluate("([i,t])=>renderFrame(i,t)", [index, pose])
            image = root / "assets" / f"{index}-{pose}.webp"
            image.write_bytes(base64.b64decode(data))
    browser.close()
