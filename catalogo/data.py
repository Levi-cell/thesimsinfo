import json
from functools import lru_cache

from django.conf import settings

ROOT = settings.BASE_DIR / "conteudo"
TYPES = {
    "truques": "Truques",
    "mods": "Mods",
    "cc": "Conteúdo personalizado",
    "pacotes": "Pacotes",
    "guias": "Guias",
}
PLATFORMS = ["Windows", "macOS", "PlayStation", "Xbox"]


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def records():
    for path in sorted(ROOT.glob("*/*.json")):
        try:
            yield path, read(path)
        except ValueError as error:
            raise ValueError(f"{path}: JSON inválido ({error})") from error


@lru_cache
def catalog():
    items = {}
    for _, item in records():
        if item["public"]:
            item["url"] = f"/{item['type']}/{item['slug']}/"
            item["label"] = TYPES[item["type"]]
            items[item["id"]] = item
    return items


@lru_cache
def index():
    return {
        "items": {
            key: {
                k: v
                for k, v in item.items()
                if k
                not in (
                    "steps",
                    "sources",
                    "fail",
                    "note",
                    "public",
                    "slug",
                    "review",
                    "mesh",
                    "recolor",
                )
            }
            for key, item in catalog().items()
        },
        "words": read(ROOT / "vocabulario.json"),
    }
