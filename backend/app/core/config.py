import logging
import secrets
from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    """Configuración leída de variables de entorno (o de backend/.env en local).

    En Azure, los valores sensibles llegan como referencias a Key Vault en la
    configuración del App Service. Nunca se escriben en el código.
    """

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Centro de Reportería TCP"
    version: str = "0.1.0"
    environment: Literal["development", "test", "production"] = "development"
    api_prefix: str = "/api"
    # Lista separada por comas, p. ej. "http://localhost:5180,https://reportes.fgftrapani.com"
    cors_origins: str = "http://localhost:5180"

    # --- Login con Google ---
    # Client ID de OAuth (tipo "Aplicación web"). No es secreto, pero sin él no se
    # puede verificar a quién va dirigido el token: el login queda deshabilitado.
    google_client_id: str = ""
    # Solo se aceptan cuentas de Google Workspace de este dominio (claim "hd").
    dominio_permitido: str = "fgftrapani.com"

    # --- Sesión ---
    # Clave para firmar la cookie de sesión. SECRETO: en Azure viene de Key Vault.
    sesion_clave: SecretStr = SecretStr("")
    sesion_horas: int = 8
    # Cookie solo por HTTPS. Desactivar únicamente en desarrollo local.
    cookie_segura: bool = True

    # --- Microsoft Fabric (SQL analytics endpoint del Lakehouse, solo lectura) ---
    # Servidor: Lakehouse → SQL analytics endpoint → Configuración → "SQL connection string".
    # No es secreto (sin una identidad autorizada no da acceso), pero no va al repo.
    fabric_servidor: str = ""
    # Base por defecto de la conexión (el Lakehouse). Las tablas de otro Lakehouse del
    # mismo workspace se pueden nombrar con tres partes: base.esquema.tabla.
    fabric_base: str = ""
    # Con qué identidad se pide el token de Entra ID:
    #   administrada → identidad administrada del App Service (Azure). Única válida en producción.
    #   navegador    → cuenta propia, login en el navegador (desarrollo en el equipo).
    #   dispositivo  → cuenta propia, código en la consola (desarrollo dentro de Docker).
    fabric_credencial: Literal["administrada", "navegador", "dispositivo"] = "administrada"
    # Solo si la identidad administrada es "asignada por el usuario": su Client ID.
    fabric_identidad_client_id: str = ""
    # Segundos para establecer la conexión y para cada consulta.
    fabric_timeout_conexion: int = 30
    fabric_timeout_consulta: int = 60
    # Caché en memoria de las consultas: cuánto dura cada resultado (0 = sin caché) y
    # cuántos resultados distintos se guardan como máximo (se descartan los más viejos).
    fabric_cache_minutos: int = Field(default=15, ge=0)
    fabric_cache_max: int = Field(default=500, ge=1)

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def login_configurado(self) -> bool:
        return bool(self.google_client_id)

    @property
    def fabric_configurado(self) -> bool:
        return bool(self.fabric_servidor and self.fabric_base)

    @model_validator(mode="after")
    def _validar_seguridad(self) -> "Settings":
        clave = self.sesion_clave.get_secret_value()
        if self.environment == "production":
            # En producción la app no arranca con una configuración insegura.
            faltantes = []
            if len(clave) < 32:
                faltantes.append("SESION_CLAVE (32+ caracteres)")
            if not self.google_client_id:
                faltantes.append("GOOGLE_CLIENT_ID")
            if not self.cookie_segura:
                faltantes.append("COOKIE_SEGURA=true")
            # En un servidor no hay nadie para hacer un login interactivo, y los datos
            # deben leerse con la identidad de la app, no con la cuenta de una persona.
            if self.fabric_credencial != "administrada":
                faltantes.append("FABRIC_CREDENCIAL=administrada")
            if faltantes:
                raise ValueError(f"Configuración de producción incompleta: {', '.join(faltantes)}")
        elif not clave:
            # En desarrollo se genera una clave temporal: las sesiones se pierden al
            # reiniciar el backend. Para evitarlo, definir SESION_CLAVE en backend/.env.
            logger.warning("SESION_CLAVE no definida: se usa una clave temporal de desarrollo.")
            self.sesion_clave = SecretStr(secrets.token_urlsafe(48))
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
