"""Lectura de la capa oro en Microsoft Fabric (SQL analytics endpoint).

Es el ÚNICO lugar de la app que habla con Fabric. Garantías:

- Solo lectura: se aceptan consultas que empiezan con SELECT o WITH, de una sola
  sentencia. Además, el SQL analytics endpoint no permite escribir en las tablas del
  Lakehouse y la identidad de la app solo tiene permiso de lectura.
- Consultas parametrizadas: la plantilla SQL es texto fijo del código
  (`LiteralString`); los valores del usuario viajan aparte, como parámetros `?`.
- Sin secretos: el token de Entra ID lo da la identidad administrada (Azure) o la
  cuenta propia (desarrollo). No hay usuario ni contraseña en ningún lado.
"""

import logging
import re
import threading
import time
from collections.abc import Callable, Mapping, Sequence
from datetime import UTC, datetime
from functools import lru_cache
from typing import Annotated, Any, LiteralString

from fastapi import Depends, Request
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.core.datos.cache import CacheTTL
from app.core.datos.fuente import ErrorDatos, Fila, FuenteDatos, Lectura
from app.core.datos.identificadores import citar

logger = logging.getLogger(__name__)

_SOLO_LECTURA = re.compile(r"^\s*(SELECT|WITH)\b", re.IGNORECASE)
_SERVIDOR = re.compile(r"^[A-Za-z0-9.-]+$")
_BASE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


class FabricNoConfigurado(ErrorDatos):
    pass


class _ProveedorToken:
    """Entrega el token de Entra ID al driver.

    La credencial se crea recién en la primera consulta (la app arranca aunque Fabric
    no esté disponible) y el candado evita dos logins simultáneos en desarrollo.
    `azure-identity` guarda el token en memoria y lo renueva solo antes de que venza.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._credencial: Any = None
        self._candado = threading.Lock()

    def _crear(self) -> Any:
        # Import diferido: los tests y el arranque no necesitan azure-identity cargado.
        from azure.identity import (
            DeviceCodeCredential,
            InteractiveBrowserCredential,
            ManagedIdentityCredential,
        )

        tipo = self._settings.fabric_credencial
        if tipo == "administrada":
            client_id = self._settings.fabric_identidad_client_id or None
            return ManagedIdentityCredential(client_id=client_id)
        if tipo == "navegador":
            return InteractiveBrowserCredential()
        return DeviceCodeCredential()

    def get_token(self, *scopes: str, **kwargs: Any) -> Any:
        with self._candado:
            if self._credencial is None:
                self._credencial = self._crear()
            return self._credencial.get_token(*scopes, **kwargs)


def _conectar_mssql(cadena: str, token_provider: Any, timeout: int) -> Any:
    import mssql_python  # import diferido, igual que azure-identity

    return mssql_python.connect(cadena, token_provider=token_provider, timeout=timeout)


class Fabric(FuenteDatos):
    """Implementación de `FuenteDatos` sobre el SQL analytics endpoint de Fabric."""

    def __init__(
        self,
        settings: Settings,
        conectar: Callable[[str, Any, int], Any] = _conectar_mssql,
        reloj: Callable[[], float] = time.monotonic,
    ) -> None:
        self._settings = settings
        self._conectar = conectar
        self._token = _ProveedorToken(settings)
        self._cache: CacheTTL[Lectura] = CacheTTL(
            segundos=settings.fabric_cache_minutos * 60,
            maximo=settings.fabric_cache_max,
            reloj=reloj,
        )

    @property
    def configurado(self) -> bool:
        return self._settings.fabric_configurado

    def _cadena_conexion(self) -> str:
        servidor, base = self._settings.fabric_servidor, self._settings.fabric_base
        # Se validan para que nadie pueda inyectar opciones en la cadena de conexión
        # (p. ej. un ";" seguido de otra opción) desde la configuración.
        if not _SERVIDOR.match(servidor) or not _BASE.match(base):
            raise FabricNoConfigurado("La conexión a Fabric está mal configurada.")
        return f"Server={servidor},1433;Database={base};Encrypt=yes;TrustServerCertificate=no;"

    def _armar_sql(self, plantilla: LiteralString, nombres: Mapping[str, str] | None) -> str:
        if not _SOLO_LECTURA.match(plantilla) or ";" in plantilla:
            # Error de programación, no del usuario: se corta antes de llegar a Fabric.
            raise ValueError("Solo se permiten consultas SELECT/WITH de una sentencia.")
        return plantilla.format(**{k: citar(v) for k, v in (nombres or {}).items()})

    def _ejecutar(self, sql: str, parametros: tuple[Any, ...]) -> list[Fila]:
        if not self.configurado:
            raise FabricNoConfigurado("La conexión a Fabric no está configurada.")
        cadena = self._cadena_conexion()

        try:
            conexion = self._conectar(cadena, self._token, self._settings.fabric_timeout_conexion)
            try:
                conexion.timeout = self._settings.fabric_timeout_consulta
                cursor = conexion.cursor()
                cursor.execute(sql, parametros)
                columnas = [d[0] for d in cursor.description]
                return [dict(zip(columnas, fila, strict=True)) for fila in cursor.fetchall()]
            finally:
                conexion.close()
        except Exception as exc:
            # El detalle técnico queda en el log del servidor; al usuario, un mensaje claro.
            # No se registran los parámetros: el log no guarda lo que consultó cada usuario.
            logger.error("Error al consultar Fabric: %s: %s", type(exc).__name__, exc)
            raise ErrorDatos(
                "No se pudieron leer los datos de Fabric. Probá de nuevo en unos minutos."
            ) from exc

    def consultar(
        self,
        plantilla: LiteralString,
        parametros: Sequence[Any] = (),
        nombres: Mapping[str, str] | None = None,
    ) -> list[Fila]:
        """Ejecuta una consulta (sin caché) y devuelve sus filas como diccionarios.

        - `plantilla`: SQL fijo del código. Los nombres de tablas y columnas van como
          `{clave}` y se completan con `nombres` (de la configuración, validados y
          entre corchetes). Los valores van como `?`.
        - `parametros`: los valores de los `?`, en orden. Nunca se pegan en el SQL.
        """
        return self._ejecutar(self._armar_sql(plantilla, nombres), tuple(parametros))

    def leer(
        self,
        plantilla: LiteralString,
        parametros: Sequence[Any] = (),
        nombres: Mapping[str, str] | None = None,
    ) -> Lectura:
        """Como `consultar`, pero usa la caché y devuelve también cuándo se leyó.

        Es lo que usan los reportes. La clave de la caché es el SQL final más los
        parámetros: dos pedidos con los mismos filtros comparten el resultado.
        """
        sql = self._armar_sql(plantilla, nombres)
        params = tuple(parametros)

        def calcular() -> Lectura:
            filas = self._ejecutar(sql, params)
            return Lectura(filas=filas, leido_en=datetime.now(UTC))

        return self._cache.obtener((sql, params), calcular)

    def limpiar_cache(self) -> None:
        self._cache.limpiar()


@lru_cache
def get_fabric() -> Fabric:
    """Una única instancia por proceso: comparte la credencial, su token y la caché."""
    return Fabric(get_settings())


def get_fuente_datos() -> FuenteDatos:
    """La fuente de datos de la app. Hoy, Fabric. Los tests la reemplazan."""
    return get_fabric()


FuenteDatosDep = Annotated[FuenteDatos, Depends(get_fuente_datos)]


async def manejar_error_datos(request: Request, exc: Exception) -> JSONResponse:
    """Convierte `ErrorDatos` en una respuesta 503 con un mensaje para el usuario."""
    return JSONResponse(status_code=503, content={"detail": str(exc)})
