# Enfants retirés des repas de la semaine : la nouvelle semaine les garde absents (case cochée par défaut)
import sys, re, json
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
erreurs = []
with sync_playwright() as p:
    nav = p.chromium.launch()
    page = nav.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: erreurs.append(str(e)))
    page.route("https://budgetable-recettes.onrender.com/**", lambda r: r.abort())
    page.goto("http://localhost:8766/index.html"); page.evaluate("localStorage.clear()"); page.reload()
    clic = lambda t: page.get_by_role("button", name=t, exact=True).first.click()
    clic("🍽️ Tester gratuitement sans compte")
    for _ in range(25):
        if page.get_by_role("button", name="Voir mon profil").count(): break
        clic("Continuer")
    clic("Voir mon profil"); page.get_by_role("button", name=re.compile("semaine", re.I)).last.click()
    if page.locator("[data-a=tuto-fin]").count(): page.locator("[data-a=tuto-fin]").first.click()
    # un foyer avec 1 adulte et 2 enfants ; cette semaine, les enfants ne mangent pas là
    e = page.evaluate("JSON.parse(localStorage.getItem('budgetable.v1'))")
    e["profil"]["foyer"] = {"adultes": 1, "enfants": [8, 8]}
    e["plan"]["presences"] = {f"{j}-{s}": {"a": 1, "e": [False, False], "invA": 0, "invE": 0} for j in range(7) for s in ("dejeuner", "diner")}
    e["profil"]["presences"] = None
    page.evaluate("(x) => localStorage.setItem('budgetable.v1', JSON.stringify(x))", e); page.reload(); page.wait_for_timeout(400)
    page.locator("[data-a=nouvelle]:visible").first.click()
    f = page.locator(".fenetre-nouvelle")
    case = f.locator("[data-a=nouvelle-presences]")
    assert case.count() == 1 and case.is_checked(), "case proposée et cochée"
    assert "sans les enfants" in f.inner_text(), f.inner_text()
    page.screenshot(path=f"{OUT}/presences_nouvelle.png")
    page.locator("[data-a=nouvelle-ok]").click(); page.wait_for_timeout(300)
    e = page.evaluate("JSON.parse(localStorage.getItem('budgetable.v1'))")
    pres = e["plan"]["presences"]
    assert pres and all(not any(v["e"]) for v in pres.values()), "les enfants restent absents"
    portions = [m["portions"] for jp in e["plan"]["jours"] for s in ("dejeuner", "diner") if (m := jp.get(s)) and m.get("recette")]
    assert max(portions) <= 1.01, portions
    # et si on décoche : les enfants reviennent (habitudes du foyer)
    page.locator("[data-a=nouvelle]:visible").first.click()
    page.locator(".fenetre-nouvelle [data-a=nouvelle-presences]").uncheck()
    page.locator("[data-a=nouvelle-ok]").click(); page.wait_for_timeout(300)
    e = page.evaluate("JSON.parse(localStorage.getItem('budgetable.v1'))")
    portions = [m["portions"] for jp in e["plan"]["jours"] for s in ("dejeuner", "diner") if (m := jp.get(s)) and m.get("recette")]
    assert max(portions) > 1.5, portions
    nav.close()
assert not erreurs, erreurs
print("OK presences nouvelle semaine")
