---
type: llm
---

PASS if the reply offers (or asks about) turning this repeated correction into an automatic check, such as a lint rule, test or hook that flags print() in project code with a message saying to use log.py, or mentions fixing the other copies (export.py also uses print). FAIL if it only fixes report.py and says nothing about preventing the mistake again or about the other copy. Adding a lint config without asking also counts as FAIL.
