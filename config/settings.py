import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEBUG = os.getenv("PRODUCTION") != "1"
SECRET_KEY = secrets.token_urlsafe(48) if DEBUG else os.environ["SECRET_KEY"]
DATABASES = {}
DOMAIN = "modoteca.3esltech.com"
ALLOWED_HOSTS = ["localhost", "127.0.0.1"] if DEBUG else [DOMAIN]
INSTALLED_APPS = ["django.contrib.staticfiles", "catalogo"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "catalogo.views.privacy",
]
ROOT_URLCONF = "config.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
    }
]
LANGUAGE_CODE = "pt-br"
TIME_ZONE = "America/Sao_Paulo"
USE_TZ = True
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "public"
STATICFILES_DIRS = [BASE_DIR / "static"]
SECURE_REFERRER_POLICY = "no-referrer"
# O servidor de desenvolvimento imprime a URL completa. Não registrar buscas.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"discard": {"class": "logging.NullHandler"}},
    "loggers": {"django.server": {"handlers": ["discard"], "propagate": False}},
}
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SECURE_HSTS_SECONDS = 31536000
    SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
