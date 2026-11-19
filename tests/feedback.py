"""Run the isolated browser feedback checks (no login, email, or real DMs)."""
import os,shutil,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
node=os.environ.get('NODE') or shutil.which('node')
if not node:raise SystemExit('Set NODE and PLAYWRIGHT_MODULE to the installed Node and Playwright package.')
subprocess.run([node,str(root/'tests/feedback.cjs')],check=True,env=os.environ)
