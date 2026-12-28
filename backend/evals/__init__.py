"""Tests for how well Mate interviews. See README.md in this folder."""

import os
import tempfile
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")
# Before anything imports store.py: a test must never write to the real interviews.
os.environ["INTERVIEWS_DB"] = str(Path(tempfile.mkdtemp(prefix="evals-")) / "interviews.db")
