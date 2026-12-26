from django.core.management.base import BaseCommand, CommandError

from catalogo.data import PLATFORMS, ROOT, read, records
from catalogo.validate import dated, secure, validate


class Command(BaseCommand):
    def handle(self, **options):
        try:
            count = validate(records())
            v = read(ROOT / "versoes.json")
            if (
                not secure(v["source"])
                or not dated(v["review"])
                or not all(v[p] is None or isinstance(v[p], str) for p in PLATFORMS)
            ):
                raise ValueError("versoes.json: referência inválida")
            if not all(
                isinstance(w, str) for w in read(ROOT / "vocabulario.json").values()
            ):
                raise ValueError("vocabulario.json: sinônimo inválido")
        except (ValueError, TypeError, KeyError, AttributeError) as error:
            raise CommandError(str(error)) from error
        self.stdout.write(f"{count} fichas públicas validadas.")
