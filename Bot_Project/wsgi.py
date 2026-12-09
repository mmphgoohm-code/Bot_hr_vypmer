import os
import sys
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent
if str(PROJECT_DIR) not in sys.path:
    sys.path.insert(0, str(PROJECT_DIR))

# Default WSGI mode when served via PythonAnywhere uWSGI workers unless explicitly overridden
os.environ.setdefault("BOT_EXECUTION_MODE", "wsgi")

from app import create_app

application = create_app()
