from django.urls import path

from catalogo import views

handler404 = views.missing
urlpatterns = [
    path("healthz/", views.health),
    path("sitemap.xml", views.sitemap),
    path("", views.page),
    path("<slug:section>/", views.page),
    path("<slug:section>/<slug:slug>/", views.page),
]
