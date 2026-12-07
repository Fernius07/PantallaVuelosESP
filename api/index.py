"""Vercel ASGI entrypoint exposing the Starlette app."""

from __future__ import annotations

from pathlib import Path
import sys

ROOT_DIR = str(Path(__file__).resolve().parent.parent)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from web_server import app  # noqa: E402, F401
