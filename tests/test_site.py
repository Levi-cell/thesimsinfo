from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

from django.contrib.staticfiles import finders
from django.test import SimpleTestCase, override_settings

from catalogo.data import catalog, index, records
from catalogo.validate import validate
from catalogo.views import shared


class Site(SimpleTestCase):
    def test_routes(self):
        for route in [
            "/",
            "/healthz/",
            "/sitemap.xml",
            "/buscar/",
            "/colecao/",
            "/sobre/",
            "/mods/",
            "/cc/",
            "/truques/",
            "/guias/",
            "/pacotes/",
        ] + [x["url"] for x in catalog().values()]:
            with self.subTest(route=route):
                response = self.client.get(route)
                self.assertEqual(response.status_code, 200)
                self.assertIn("Content-Security-Policy", response)
                self.assertFalse(response.cookies)
        self.assertTrue(finders.find("app.mjs"))
        self.assertFalse(Path("db.sqlite3").exists())

    @override_settings(DEBUG=False)
    def test_error(self):
        self.assertContains(
            self.client.get("/mods/nada/"), "Página não encontrada", status_code=404
        )

    def test_editorial(self):
        page = self.client.get("/truques/fortuna/")
        self.assertContains(page, "50.000")
        self.assertContains(page, 'data-copy="motherlode"')
        self.assertContains(
            self.client.get("/truques/vet/"),
            "stats.set_skill_level major_veterinarian 7",
        )
        self.assertNotContains(self.client.get("/?q=privado123"), "privado123")

    def test_draft(self):
        rows = list(records())
        draft = {
            **rows[0][1],
            "id": "rascunho-privado-teste-9271",
            "slug": "rascunho-privado-teste-9271",
            "public": False,
        }

        def clear():
            for cached in (catalog, index, shared):
                cached.cache_clear()

        clear()
        self.addCleanup(clear)
        with patch("catalogo.data.records", return_value=rows + [(rows[0][0], draft)]):
            self.assertNotIn("rascunho-privado-teste-9271", index()["items"])
            for route in ("/", "/buscar/", "/sitemap.xml"):
                self.assertNotContains(
                    self.client.get(route), "rascunho-privado-teste-9271"
                )

    def test_data_editorial_em_sao_paulo(self):
        from datetime import datetime, timezone

        from catalogo.validate import dated

        # 02h30 UTC ainda é a noite anterior em São Paulo.
        instant = datetime(2026, 12, 26, 2, 30, tzinfo=timezone.utc)
        with patch("django.utils.timezone.now", return_value=instant):
            self.assertTrue(dated("2026-12-25"))
            self.assertFalse(dated("2026-12-26"))
            self.assertFalse(dated("2026-02-30"))

    def test_validation(self):
        rows = list(records())
        self.assertTrue(validate(rows))
        for id, changes in [
            ("vet", {"limits": [0, 11]}),
            ("vet", {"slug": "mil"}),
            ("vet", {"sources": ["http://invalid.test"]}),
            ("core-library", {"public": False}),
            ("core-library", {"dependencies": {"plumbbros": "1"}}),
            ("plumbbros", {"optional": ["estacoes"]}),
            ("vet", {"required": ["no"]}),
            ("vet", {"id": "mil"}),
        ]:
            copy = deepcopy(rows)
            next(x for _, x in copy if x["id"] == id).update(changes)
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                validate(copy)
