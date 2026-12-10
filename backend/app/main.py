"""Punto de entrada: arma la app juntando core, portal y sistemas registrados.

Es la "raíz de composición": el único módulo que conoce todas las piezas.
Ninguna lógica de negocio vive acá.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.datos import ErrorDatos, manejar_error_datos
from app.core.sistema import Sistema
from app.portal.api import router as portal_router
from app.portal.auth import router as auth_router
from app.registro import SISTEMAS


def create_app(sistemas: tuple[Sistema, ...] = SISTEMAS) -> FastAPI:
    settings = get_settings()

    ids = [s.id for s in sistemas]
    if len(ids) != len(set(ids)):
        raise ValueError(f"Hay sistemas registrados con el mismo id: {ids}")

    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        openapi_url=f"{settings.api_prefix}/openapi.json",
        docs_url=f"{settings.api_prefix}/docs",
        redoc_url=None,
    )
    app.state.sistemas = sistemas
    # Si Fabric no responde, los endpoints de datos devuelven 503 con un mensaje claro.
    app.add_exception_handler(ErrorDatos, manejar_error_datos)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    app.include_router(portal_router, prefix=settings.api_prefix)
    app.include_router(auth_router, prefix=settings.api_prefix)
    for sistema in sistemas:
        app.include_router(
            sistema.router, prefix=f"{settings.api_prefix}/{sistema.id}", tags=[sistema.nombre]
        )
    return app


app = create_app()
