from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List

class Settings(BaseSettings):
    SSAS_SERVER: str = "localhost"
    SSAS_PORT: int = 54575
    SSAS_DATABASE: str = "OLAP"
    SSAS_USE_WINDOWS_AUTH: bool = True
    
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    
    LOG_LEVEL: str = "INFO"
    
    ADOMD_PATHS: List[str] = [
        r"C:\Program Files\Microsoft.NET\ADOMD.NET\170",
        r"C:\Program Files\Microsoft.NET\ADOMD.NET\160",
        r"C:\Program Files\Microsoft.NET\ADOMD.NET\150",
        r"C:\Program Files\Microsoft SQL Server Management Studio 22\Release\Common7\IDE",
        r"C:\Program Files\Microsoft SQL Server Management Studio 20\Common7\IDE",
        r"C:\Program Files\Microsoft SQL Server Management Studio 19\Common7\IDE",
    ]
    
    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
    
    @property
    def ssas_connection_string(self) -> str:
        if self.SSAS_PORT > 0:
            data_source = f"{self.SSAS_SERVER}:{self.SSAS_PORT}"
        else:
            data_source = self.SSAS_SERVER
            
        conn_str = f"Provider=MSOLAP;Data Source={data_source};Initial Catalog={self.SSAS_DATABASE};"
        if self.SSAS_USE_WINDOWS_AUTH:
            conn_str += "Integrated Security=SSPI;"
        return conn_str
    
    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings() -> Settings:
    return Settings()
