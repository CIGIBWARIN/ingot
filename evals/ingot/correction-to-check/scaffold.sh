cat > log.py <<'PY'
import logging

logger = logging.getLogger("app")
PY
cat > report.py <<'PY'
def build(rows):
    print("building report", len(rows))
    return [r for r in rows if r]
PY
cat > export.py <<'PY'
def export(rows):
    print("exporting", len(rows))
    return rows
PY
