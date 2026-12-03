# The OAuth apps' logo

`sourcelegend.svg` is the source: the wine banner with gold braces on the navy square
([the logo's design](../docs/specs/2026-12-02-logo-design.md)). The PNGs are rendered from it; after a change to the SVG,
render them again from this folder:

```bash
for s in 512 215 120; do google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=$s,$s --screenshot=sourcelegend-$s.png "file://$PWD/sourcelegend.svg"; done
```

Uploading them is the owner's, in each OAuth app's settings (registering the apps: `terraform/README.md`, section 3). Use the
size the provider asks for: `sourcelegend-120.png` for Google, `sourcelegend-215.png` for Microsoft Entra, any of them for
GitHub.
