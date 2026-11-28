#!/usr/bin/env python3
"""Ask for an Anthropic API key (input hidden) and save it into .env.

Usage, from the project folder:
    python3 scripts/set-api-key.py
"""
import getpass
import os
import re

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(root, ".env")
example_path = os.path.join(root, ".env.example")

if os.path.exists(env_path):
    text = open(env_path, encoding="utf-8").read()
else:
    text = open(example_path, encoding="utf-8").read()

key = getpass.getpass("Paste your Anthropic API key (it stays hidden), then press Enter: ").strip()
if not key:
    print("Nothing entered; .env not changed.")
    raise SystemExit(1)
if not key.startswith("sk-ant-"):
    print("Warning: that doesn't look like an Anthropic key (they start with sk-ant-). Saving anyway.")

line = "ANTHROPIC_API_KEY=" + key
if re.search(r"(?m)^ANTHROPIC_API_KEY=.*$", text):
    text = re.sub(r"(?m)^ANTHROPIC_API_KEY=.*$", lambda _m: line, text)
else:
    text = line + "\n" + text

with open(env_path, "w", encoding="utf-8") as f:
    f.write(text)
os.chmod(env_path, 0o600)
print("Saved to .env. Restart the server to use it.")
