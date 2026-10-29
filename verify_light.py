import asyncio
from playwright.async_api import async_playwright
import pathlib

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 1024})

        html_path = pathlib.Path("brain_atlas_viewer.html").resolve()
        await page.goto(f"file://{html_path}")

        await page.wait_for_selector("#plotDiv")
        await asyncio.sleep(2)

        await page.screenshot(path="sagittal_light_viewer.png")
        await browser.close()

asyncio.run(run())
