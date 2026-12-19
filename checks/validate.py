"""Check the package that will actually be distributed (Python standard library + Node)."""
from pathlib import Path
import json, re, subprocess

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "skin.json").read_text(encoding="utf-8-sig"))
for name in ("name", "author", "description", "version"):
    assert manifest.get(name), name

def local(parent, target):
    f = (parent / target).resolve()
    assert f.is_relative_to(root) and f.is_file(), f"Missing or external dependency: {target}"
    return f

def walk(obj, key=None):
    if isinstance(obj, dict):
        for k, v in obj.items():
            walk(v, k)
    elif isinstance(obj, list):
        for v in obj:
            walk(v, key)
    elif isinstance(obj, str):
        if key in ("TargetCss", "TargetJs", "Steam-WebKit", "src"):
            local(root, obj)
        if key in ("MatchRegexString", "affects"):
            subprocess.run(["node", "-e", "new RegExp(process.argv[1])", obj], check=True)
walk(manifest)

css = list(root.rglob("*.css"))
js = list(root.rglob("*.js"))
tokens = set()
refs = set()
for f in css:
    s = f.read_text(encoding="utf-8-sig")
    for target in re.findall(r'@import\s+(?:url\(\s*)?["\']([^"\']+)', s):
        local(f.parent, target)
    for target in re.findall(r'url\(\s*["\']?([^\s"\')]+)', s):
        if not target.startswith(('#', 'data:', 'https://')):
            local(f.parent, target)
    tokens.update(re.findall(r'(--f2-[\w-]+)\s*:', s))
    refs.update(re.findall(r'var\((--f2-[\w-]+)\s*\)', s))
    assert not re.search(r'@font-face|fluenty|vesper|dwmx',s,re.I), f
script = "\n".join(f.read_text(encoding="utf-8-sig") for f in js)
tokens.update(re.findall(r'setProperty\(["\'](--f2-[\w-]+)', script))
assert not refs - tokens, f"Undefined Cinder CSS tokens: {sorted(refs - tokens)}"
for f in js:
    s=f.read_text(encoding="utf-8-sig")
    assert not re.search(r'fluenty|vesper|dwmx',s,re.I), f
    for target in re.findall(r'import\s+[^;]*?from\s*["\']([^"\']+)', s):
        assert target.startswith('.'), target
        local(f.parent,target)
    subprocess.run(["node", "--input-type=module", "--check"], input=s, text=True, check=True)
assert not list(root.rglob("*.woff*")) and not list(root.rglob("*.ttf"))
assert len([p for p in manifest["Patches"] if p.get("TargetJs")]) == 1
print(f"OK: manifest, {len(css)} CSS / {len(js)} JS, imports, tokens, syntax; no bundled fonts")
