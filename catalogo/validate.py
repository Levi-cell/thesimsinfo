import re
from datetime import date
from urllib.parse import urlsplit

from django.utils import timezone

from .data import PLATFORMS, TYPES


def secure(url):
    if not isinstance(url, str) or re.search(r"[\s\\]", url):
        return False
    parts = urlsplit(url)
    return (
        parts.scheme == "https"
        and bool(parts.hostname)
        and "." in parts.hostname
        and not parts.username
        and not parts.port
    )


def dated(value):
    # A data editorial segue o fuso da publicação também em estações Windows.
    if not isinstance(value, str):
        return False
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        return False
    return parsed.isoformat() == value and parsed <= timezone.localdate()


def valid_id(value):
    return isinstance(value, str) and re.fullmatch("[a-z][a-z0-9-]{0,62}", value)


def validate(rows):
    seen = {}
    routes = set()

    def check(condition, field):
        if not condition:
            raise ValueError(f"{path}: campo inválido ou conflitante: {field}")

    def strings(key, allow_empty=False):
        seq = x.get(key)
        check(
            isinstance(seq, list)
            and (seq or allow_empty)
            and all(isinstance(s, str) and s.strip() for s in seq)
            and len(seq) == len(set(seq)),
            key,
        )

    for path, x in rows:
        check(isinstance(x, dict), "ficha")
        for k in ("id", "slug"):
            check(
                valid_id(x.get(k))
                and x[k] not in {"buscar", "colecao", "sobre", "healthz", "static"},
                k,
            )
        check(x["id"] not in seen, "id")
        check(x.get("type") in TYPES and x["type"] == path.parent.name, "type")
        route = x["type"], x["slug"]
        check(route not in routes, "slug")
        routes.add(route)
        seen[x["id"]] = (path, x)
        check(x["id"] not in ("constructor", "prototype"), "id")
        check(type(x.get("public")) is bool, "public")
        for k in ("title", "summary", "category"):
            check(isinstance(x.get(k), str) and x[k].strip(), k)
        for k in ("steps", "keywords", "platforms", "required", "optional", "sources"):
            strings(k, k in ("keywords", "required", "optional"))
        check(set(x["platforms"]) <= set(PLATFORMS), "platforms")
        check(not set(x["required"]) & set(x["optional"]), "optional")
        check(all(map(secure, x["sources"])), "sources")
        check(dated(x.get("review")), "review")
        if x["type"] == "guias":
            check(isinstance(x.get("fail"), str) and x["fail"], "fail")
        if x["type"] == "truques":
            check(isinstance(x.get("activation"), str), "activation")
            if x["id"] == "vet" or "limits" in x:
                check(
                    x.get("limits") in ([1, 10], [1, 5])
                    and bool(
                        re.fullmatch(
                            r"stats\.set_skill_level [a-z]+_[a-z]+",
                            x.get("command", ""),
                        )
                    ),
                    "limits",
                )
                if x["id"] == "vet":
                    check("pets" in x["required"] and x["limits"] == [1, 10], "limits")
            if "command" in x:
                check(
                    isinstance(x["command"], str)
                    and re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_ .]{0,90}", x["command"]),
                    "command",
                )
                check(
                    ("limits" in x)
                    == x["command"].startswith("stats.set_skill_level "),
                    "command/limits",
                )
        if x["type"] == "cc":
            for k in ("mesh", "style"):
                check(isinstance(x.get(k), str) and x[k], k)
            check(x.get("recolor") in (True, False, None), "recolor")
        if x["type"] in ("mods", "cc"):
            check(set(x["platforms"]) <= set(PLATFORMS[:2]), "platforms")
            check(isinstance(x.get("author"), str) and x["author"], "author")
            check(
                "version" in x
                and (x["version"] is None or isinstance(x["version"], str)),
                "version",
            )
            check(type(x.get("requirementsKnown")) is bool, "requirementsKnown")
            check(
                isinstance(x.get("dependencies"), dict)
                and all(
                    v is None or isinstance(v, str) and re.fullmatch(r"\d+(\.\d+)*", v)
                    for v in x["dependencies"].values()
                ),
                "dependencies",
            )
            check("translation" in x, "translation")
            t = x["translation"]
            if t is not None:
                check(
                    isinstance(t, dict)
                    and secure(t.get("url"))
                    and all(
                        isinstance(t.get(k), str) and t[k]
                        for k in ("author", "version", "target")
                    ),
                    "translation",
                )
            check(isinstance(x.get("history"), list), "history")
            evidence = set()
            for h in x["history"]:
                check(
                    isinstance(h, dict)
                    and h.get("platform") in ["Windows", "macOS", "ambos"]
                    and h.get("status") in ("ok", "broken", "pending")
                    and secure(h.get("url"))
                    and dated(h.get("date"))
                    and all(
                        isinstance(h.get(k), str) and h[k] for k in ("game", "version")
                    ),
                    "history",
                )
                for p in PLATFORMS[:2] if h["platform"] == "ambos" else [h["platform"]]:
                    key = (p, h["game"], h["version"])
                    check(key not in evidence, "history")
                    evidence.add(key)
    for path, x in seen.values():
        if x["slug"] in seen:
            check(
                x["id"] == x["slug"] or seen[x["slug"]][1]["type"] != x["type"], "slug"
            )
    done = set()

    def visit(key, stack):
        nonlocal path
        if key in done:
            return
        path, item = seen[key]
        check(key not in stack, "dependencies (ciclo)")
        for field in ("required", "optional", "dependencies"):
            for other in item.get(field, []):
                path = seen[key][0]
                check(
                    other in seen
                    and other != key
                    and seen[other][1]["type"]
                    == ("mods" if field == "dependencies" else "pacotes")
                    and (not item["public"] or seen[other][1]["public"]),
                    field + " " + other,
                )
                visit(other, stack | {key})
        done.add(key)

    for key in seen:
        visit(key, set())
    return sum(x["public"] for _, x in seen.values())
