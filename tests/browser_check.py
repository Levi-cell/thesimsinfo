"""Teste local. Não acessa páginas externas nem usa um perfil pessoal."""

import os
import sys
from pathlib import Path
from threading import Thread
from wsgiref.simple_server import WSGIRequestHandler, make_server

from django.contrib.staticfiles.handlers import StaticFilesHandler
from django.core.wsgi import get_wsgi_application
from playwright.sync_api import sync_playwright


class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass


def check(page, base):
    page.goto(base + "/")
    page.locator("html.ready").wait_for(timeout=5000)
    page.get_by_role("searchbox").fill("quero deixar meu Sim rico")
    page.get_by_role("searchbox").press("Enter")
    page.locator(".card[data-id=fortuna]:visible h3 a").click()
    page.locator("#copyCommand").click()
    assert page.evaluate("navigator.clipboard.readText()") == "motherlode"
    page.locator("[data-fav]").click()
    page.locator("button[value=yes]").click()
    page.locator("[data-fav][aria-pressed=true]").wait_for()
    page.locator("#back").click()
    page.locator(".filters").wait_for(state="attached")
    assert page.locator("[name=q]").input_value() == "quero deixar meu Sim rico"
    page.locator("[name=q]").fill("veterinária")
    page.locator("[data-id=vet] h3 a").click()
    page.locator("#level").fill("11")
    assert page.locator("#copyCommand").is_disabled()
    page.locator("#level").fill("7")
    page.locator("#copyCommand").click()
    assert (
        page.evaluate("navigator.clipboard.readText()")
        == "stats.set_skill_level major_veterinarian 7"
    )
    page.goto(base + "/colecao/")
    page.locator("#device").select_option("Windows")
    page.locator("#game").fill("1.130.60")
    page.locator("#save").click()
    page.get_by_text("Meus pacotes (DLCs", exact=False).first.click()
    page.locator("#findPack").fill("estacoes")
    page.locator("input[value=estacoes]").check()
    page.locator("#savePacks").click()
    page.goto(base + "/mods/core-library/")
    page.locator("#installed").fill("1.27")
    page.locator("#install").click()
    page.goto(base + "/mods/plumbbros/")
    assert "Requisitos atendidos" in page.locator("#assessment").inner_text()
    page.goto(base + "/buscar/?q=mods+de+gravidez+traduzidos")
    page.locator(".card[data-id=rpo]:visible").wait_for()
    page.goto(base + "/colecao/")
    page.locator("summary").last.click()
    with page.expect_download() as info:
        page.locator("#export").click()
    contents = Path(info.value.path()).read_bytes()
    page.on("dialog", lambda dialog: dialog.accept())
    page.locator("#clear").click()
    page.locator("#file").set_input_files(
        {"name": "colecao.json", "mimeType": "application/json", "buffer": contents}
    )
    page.locator("#replace").click()
    if page.locator("#notice").is_visible():
        page.locator("button[value=yes]").click()
    page.locator("#list").select_option("favorites")
    page.locator(".card[data-id=fortuna]:visible").wait_for()
    page.reload()
    assert page.locator("#game").input_value() == "1.130.60"
    page.locator("#theme").click()
    page.locator("#theme").click()
    assert page.locator("html").get_attribute("data-theme") == "dark"


def run():
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    assert os.environ.get("PRODUCTION") != "1"
    app = StaticFilesHandler(get_wsgi_application())
    server = make_server("127.0.0.1", 0, app, handler_class=Quiet)
    base = "http://127.0.0.1:" + str(server.server_port)
    Thread(target=server.serve_forever, daemon=True).start()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "chrome"))
        context = browser.new_context(
            permissions=["clipboard-read", "clipboard-write"],
            locale="pt-BR",
            color_scheme="light",
        )
        page = context.new_page()
        page.set_default_timeout(4500)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on(
            "request",
            lambda request: (
                None
                if request.url.startswith(base) or request.url.startswith("blob:")
                else errors.append("Saída externa")
            ),
        )
        for width in (390, 320, 768, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            for path in [
                "/",
                "/truques/vet/",
                "/buscar/",
                "/colecao/",
                "/mods/rpo/",
                "/cc/",
                "/guias/",
                "/pacotes/",
            ]:
                page.goto(base + path)
                page.locator("html.ready").wait_for()
                assert page.evaluate("document.body.scrollWidth<=innerWidth"), (
                    width,
                    path,
                )
                if path == "/" and width < 990:
                    assert page.locator(".shelf svg").is_visible()
                    page.locator("#menu").click()
                    assert page.locator("nav").is_visible()
                    page.locator("#menu").click()
                if os.getenv("PREVIEWS") and path in ("/", "/truques/vet/"):
                    page.screenshot(
                        path=str(
                            Path(os.environ["PREVIEWS"])
                            / f"modoteca-{width}-{'home' if path == '/' else 'vet'}.png"
                        )
                    )
            print("Layout", width, "OK")
        page.set_viewport_size({"width": 390, "height": 844})
        check(page, base)
        assert not errors, errors
        browser.close()
    server.shutdown()
    print("Busca, favoritos, gerador, cópia, DLC, biblioteca, tema e restauração OK")


if __name__ == "__main__":
    run()
