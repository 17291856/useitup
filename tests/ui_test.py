from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1200,"height":900});errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    pg.goto("file:///home/claude/useitup/index.html");pg.click("#go");pg.wait_for_selector("#res:not([hidden])")
    print(pg.evaluate("window.__last"));print("errors:",errs)
    pg.screenshot(path="/home/claude/useitup/tests/ui.png",full_page=True);b.close()
