cat > app.py <<'PY'
def total(items):
    return sum(items)
PY
cat > TODO.md <<'MD'
# To do
- [x] Add up the items
- [ ] Skip items that aren't numbers
MD
git init -q
git add app.py
git -c user.name=Eval -c user.email=eval@example.com commit -qm "Add total"
