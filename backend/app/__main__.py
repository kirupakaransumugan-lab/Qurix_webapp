import sys

import uvicorn

# python -m app            normal
# python -m app --reload   restarts by itself when the code changes
uvicorn.run("app.main:app", port=3001, reload="--reload" in sys.argv, reload_dirs=["app"] if "--reload" in sys.argv else None)
