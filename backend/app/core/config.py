from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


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

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
