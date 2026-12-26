from functools import lru_cache

from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import redirect, render

from .data import PLATFORMS, ROOT, TYPES, catalog, index, read

PAGES = {
    **TYPES,
    "": "Início",
    "buscar": "Buscar",
    "colecao": "Minha coleção",
    "sobre": "Sobre e privacidade",
}


def privacy(next_response):
    def wrapped(request):
        request.get_host()
        response = next_response(request)
        response["Content-Security-Policy"] = (
            "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; connect-src 'none'"
        )
        return response

    return wrapped


def health(request):
    return HttpResponse("ok", content_type="text/plain")


def sitemap(request):
    routes = ["/" + (key + "/" if key else "") for key in PAGES] + [
        x["url"] for x in catalog().values()
    ]
    body = "".join(
        f"<url><loc>https://{settings.DOMAIN}{url}</loc></url>" for url in routes
    )
    return HttpResponse(
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + body
        + "</urlset>",
        content_type="application/xml",
    )


@lru_cache
def shared():
    items = [
        {**item, "pack_names": [catalog()[key]["title"] for key in item["required"]]}
        for item in catalog().values()
    ]
    groups = {k: [x for x in items if x["type"] == k] for k in TYPES}
    return dict(
        types=TYPES,
        platforms=PLATFORMS,
        nav=[(k, t, len(groups[k])) for k, t in TYPES.items()],
        packs=sorted(groups["pacotes"], key=lambda x: (x["category"], x["title"])),
        total=len(items),
        data=index(),
        listing_items=items,
        versions=read(ROOT / "versoes.json"),
    )


def missing(request, exception=None):
    return render(
        request,
        "base.html",
        {**shared(), "title": "Página não encontrada", "section": "erro"},
        status=404,
    )


def page(request, section="", slug=None):
    if section not in PAGES:
        return missing(request)
    items = catalog()
    rows = [
        x
        for x in shared()["listing_items"]
        if x["type"] == section or section in ("buscar", "colecao")
    ]
    ctx = {**shared(), "title": PAGES[section], "section": section, "rows": rows}
    if slug:
        item = next(
            (x for x in rows if x["slug"] == slug and x["type"] == section), None
        )
        if not item:
            if slug in items and items[slug]["type"] == section:
                return redirect(items[slug]["url"], permanent=True)
            return missing(request)

        def links(x):
            return x["required"] + x["optional"] + list(x.get("dependencies", {}))

        related = [
            x
            for x in items.values()
            if x != item
            and (
                x["id"] in links(item)
                or item["id"] in links(x)
                or x["category"] == item["category"]
            )
        ]
        ctx.update(
            default_command=item.get("command", "")
            + (
                " 7"
                if item.get("limits") == [1, 10]
                else " 3"
                if item.get("limits")
                else ""
            ),
            title=item["title"],
            item=item,
            related=related,
            required=[items[k] for k in item["required"]],
            optional=[items[k] for k in item["optional"]],
            deps=[(items[k], v) for k, v in item.get("dependencies", {}).items()],
        )
    elif not section:
        ctx.update(
            rows=[
                dict(
                    items[k],
                    pack_names=[items[p]["title"] for p in items[k]["required"]],
                )
                for k in ("fortuna", "mccc", "backup", "objetos", "rpo", "vet")
                if k in items
            ]
        )
    else:
        ctx.update(
            categories=sorted({x["category"] for x in rows}),
            authors=sorted({x["author"] for x in rows if "author" in x}),
        )
    return render(request, "base.html", ctx)
