#!/usr/bin/env python3
"""Bundle Yanshan Journal into a zero-dependency single-file HTML build."""

from pathlib import Path

ROOT = Path("/home/antigravity/blog")
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/ae69b2f0-8924-4252-b8c2-d422cc858533"
)


def build():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css/index.css").read_text(encoding="utf-8")

    js_files = [
        "js/assets.inline.js",
        "js/data.js",
        "js/markdown.js",
        "js/audio.js",
        "js/graph.js",
        "js/app.js",
    ]
    combined_js = "\n\n".join(
        (ROOT / rel).read_text(encoding="utf-8") for rel in js_files
    )

    # Inline CSS
    html = html.replace(
        '<link rel="stylesheet" href="./css/index.css" />',
        f"<style>\n{css}\n</style>",
    )

    # Replace external local script tags with single inline script
    script_block_old = """  <script src="./js/assets.local.js"></script>
  <script src="./js/data.js"></script>
  <script src="./js/markdown.js"></script>
  <script src="./js/audio.js"></script>
  <script src="./js/graph.js"></script>
  <script src="./js/app.js"></script>"""

    assert script_block_old in html, "Expected script block not found in index.html"
    # Escape any accidental </script> inside JS literals
    safe_js = combined_js.replace("</script>", "<\\/script>")
    html = html.replace(script_block_old, f"  <script>\n{safe_js}\n  </script>")

    dist_dir = ROOT / "dist"
    dist_dir.mkdir(parents=True, exist_ok=True)
    dist_file = dist_dir / "yanshan-blog.html"
    dist_file.write_text(html, encoding="utf-8")

    # Prepare artifact file without closing tags so write_to_file(Append=True) can finalize with ArtifactMetadata
    closing = "</body>\n</html>"
    idx = html.rfind(closing)
    assert idx != -1, "Closing tags not found"
    art_file = ART_DIR / "yanshan_blog.html"
    art_file.write_text(html[:idx], encoding="utf-8")

    print(f"Built {dist_file} ({dist_file.stat().st_size:,} bytes)")
    print(f"Staged {art_file} ({art_file.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
