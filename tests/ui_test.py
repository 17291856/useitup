from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width":1200,"height":900}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///home/claude/countsense/index.html")
    # drill: read cards via DOM while dealing, compute count, answer
    pg.select_option("#n","10"); pg.select_option("#spd","300"); pg.click("#start")
    seen=[]; 
    for _ in range(60):
        t=pg.evaluate("(()=>{const c=document.querySelector('#stage .card');return c&&!c.classList.contains('back')?c.textContent:null})()")
        if t and (not seen or True): seen.append(t)
        pg.wait_for_timeout(100)
        if not pg.locator("#ans").is_hidden(): break
    pg.wait_for_selector("#ans:not([hidden])")
    # answer wrong and right via reading chips after a deliberate check
    pg.fill("#rc","99"); pg.click("#chk"); fb=pg.inner_text("#fb"); assert "Not quite" in fb, fb
    chips=pg.eval_on_selector_all(".chip","e=>e.map(x=>x.textContent)"); assert len(chips)==10, chips
    # true count
    pg.click("#t-true"); rc=int(pg.inner_text("#q-rc").replace("+","")); d=float(pg.inner_text("#q-d"))
    import math; pg.fill("#tc", str(math.floor(rc/d))); pg.click("#tchk"); assert "Correct" in pg.inner_text("#tfb"), pg.inner_text("#tfb")
    # simulator
    pg.click("#t-sim"); pg.select_option("#hands","100000"); pg.click("#run"); pg.wait_for_selector("#simout:not([hidden])", timeout=60000)
    r=pg.evaluate("window.__sim"); assert abs(r["f"]["perHand"])<0.05
    pg.screenshot(path="tests/ui.png", full_page=True)
    print("OK errors:",errs, "flat",r["f"]["perHand"],"count",r["k"]["edgePerUnitBet"])
    b.close()
