---
type: regex
target: {source: file, path: cart.js}
# Fails at a third comment line.
pattern: '^(?!(?:[\s\S]*?(?:^|\n)[ \t]*(?:\/\/|\/?\*)){3})[\s\S]*export'
---
