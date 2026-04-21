import clr
import sys
import os
from typing import Optional, Any
import logging
from app.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

ADOMD_AVAILABLE = False
AdomdConnection = Any

for path in settings.ADOMD_PATHS:
    dll_path = os.path.join(path, "Microsoft.AnalysisServices.AdomdClient.dll")
    if os.path.exists(dll_path):
        try:
            sys.path.append(path)
            clr.AddReference(dll_path)
            from Microsoft.AnalysisServices.AdomdClient import AdomdConnection
            ADOMD_AVAILABLE = True
            break
        except Exception: continue

class SSASConnectionManager:
    def __init__(self):
        self.settings = get_settings()
        self._connection = None
    
    def connect(self):
        if not ADOMD_AVAILABLE:
            raise RuntimeError("ADOMD.NET not available")
        try:
            conn_str = self.settings.ssas_connection_string
            logger.info(f"Connecting to SSAS: {conn_str}")
            self._connection = AdomdConnection(conn_str)
            self._connection.Open()
            return self._connection
        except Exception as e:
            logger.error(f"Failed to connect to SSAS: {str(e)}")
            raise ConnectionError(f"Failed to connect: {str(e)}")
    
    def disconnect(self):
        if self._connection and self._connection.State.ToString() == "Open":
            self._connection.Close()
            self._connection = None
    
    def get_connection(self):
        if not self._connection or self._connection.State.ToString() != "Open":
            return self.connect()
        return self._connection
    
    def test_connection(self) -> bool:
        try:
            conn = self.get_connection()
            # Just check if state is open and we can access a simple property
            return conn.State.ToString() == "Open"
        except Exception as e:
            logger.error(f"Test connection failed: {str(e)}")
            return False

ssas_manager = SSASConnectionManager()
