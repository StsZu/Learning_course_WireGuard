#!/usr/bin/env python3
"""Rebuild assets/js/data.js from lessons/*.md and quizzes/*.json."""
import json, re, html, pathlib

root = pathlib.Path(__file__).resolve().parents[1]
lessons_dir = root / "lessons"
quizzes_dir = root / "quizzes"

MODULES = [
    ("01", "01-osnovy-vpn-i-wireguard.md", "Основи VPN і WireGuard", "theory", True),
    ("02", "02-kryptografichni-kliuchi.md", "Криптографічні ключі", "keys", True),
    ("03", "03-konfiguratsiya-wireguard.md", "Конфігурація WireGuard", "config", True),
    ("04", "04-wireguard-na-mikrotik.md", "WireGuard на MikroTik", "mikrotik", True),
    ("05", "05-zapusk-tuneliu-macos.md", "Запуск тунелю на macOS", "macos", True),
    ("06", "06-allowedips-i-marshrutyzatsiya.md", "AllowedIPs і маршрутизація", "routing", True),
    ("07", "07-firewall-i-nat-mikrotik.md", "Firewall і NAT", "firewall", True),
    ("08", "08-diagnostyka-wireguard.md", "Діагностика WireGuard", "diag", True),
    ("09", "09-dostup-do-lan-i-ssh.md", "Доступ до LAN і SSH", "ssh", True),
    ("10", "10-site-to-site-wireguard.md", "Site-to-site WireGuard", "s2s", True),
    ("11", "11-dns-cherez-wireguard.md", "DNS через WireGuard", "dns", True),
    ("12", "12-bezpeka-ta-ekspluatatsiya.md", "Безпека та експлуатація", "security", True),
    ("13", "13-laboratorni-roboty.md", "Лабораторні роботи", "labs", False),
    ("14", "14-pidsumkovyi-proekt.md", "Підсумковий проєкт", "project", False),
]


def md_to_html(text: str) -> str:
    text = re.sub(r"\n## Quiz\n[\s\S]*$", "\n", text)
    lines = text.splitlines()
    out = []
    i = 0
    in_code = False
    code_lang = ""
    code_buf = []
    in_ul = False
    in_ol = False
    table_rows = []

    def close_lists():
        nonlocal in_ul, in_ol
        if in_ul:
            out.append("</ul>")
            in_ul = False
        if in_ol:
            out.append("</ol>")
            in_ol = False

    def flush_table():
        nonlocal table_rows
        if not table_rows:
            return
        out.append('<div class="table-wrap"><table>')
        for ri, row in enumerate(table_rows):
            cells = [c.strip() for c in row.strip("|").split("|")]
            if all(re.match(r"^:?-+:?$", c.replace(" ", "")) for c in cells):
                continue
            tag = "th" if ri == 0 else "td"
            out.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>")
        out.append("</table></div>")
        table_rows = []

    def inline(s: str) -> str:
        s = html.escape(s)
        s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
        s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
        s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", s)
        return s

    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            if not in_code:
                close_lists()
                flush_table()
                in_code = True
                code_lang = line[3:].strip()
                code_buf = []
            else:
                lang_cls = f" language-{html.escape(code_lang)}" if code_lang else ""
                out.append(
                    f'<pre class="code-block{lang_cls}"><code>{html.escape(chr(10).join(code_buf))}</code></pre>'
                )
                in_code = False
            i += 1
            continue
        if in_code:
            code_buf.append(line)
            i += 1
            continue

        if line.strip().startswith("|") and "|" in line[1:]:
            close_lists()
            table_rows.append(line)
            i += 1
            continue
        elif table_rows:
            flush_table()

        if not line.strip():
            close_lists()
            i += 1
            continue

        m = re.match(r"^(#{1,4})\s+(.*)$", line)
        if m:
            close_lists()
            level = len(m.group(1))
            out.append(f"<h{level}>{inline(m.group(2))}</h{level}>")
            i += 1
            continue

        m = re.match(r"^[-*]\s+(.*)$", line)
        if m:
            if in_ol:
                out.append("</ol>")
                in_ol = False
            if not in_ul:
                out.append("<ul>")
                in_ul = True
            out.append(f"<li>{inline(m.group(1))}</li>")
            i += 1
            continue

        m = re.match(r"^(\d+)\.\s+(.*)$", line)
        if m:
            if in_ul:
                out.append("</ul>")
                in_ul = False
            if not in_ol:
                out.append("<ol>")
                in_ol = True
            out.append(f"<li>{inline(m.group(2))}</li>")
            i += 1
            continue

        if line.startswith(">"):
            close_lists()
            out.append(f"<blockquote>{inline(line.lstrip('> ').strip())}</blockquote>")
            i += 1
            continue

        if re.match(r"^-{3,}$", line.strip()):
            close_lists()
            out.append("<hr>")
            i += 1
            continue

        close_lists()
        out.append(f"<p>{inline(line)}</p>")
        i += 1

    close_lists()
    flush_table()
    if in_code:
        out.append(f'<pre class="code-block"><code>{html.escape(chr(10).join(code_buf))}</code></pre>')
    return "\n".join(out)


def main():
    modules = []
    for mid, fname, title, accent, has_quiz in MODULES:
        md = (lessons_dir / fname).read_text(encoding="utf-8")
        quiz = None
        if has_quiz:
            quiz = json.loads((quizzes_dir / f"{mid}.json").read_text(encoding="utf-8"))
            assert len(quiz) == 6, mid
        modules.append(
            {
                "id": mid,
                "file": fname,
                "title": title,
                "accent": accent,
                "hasQuiz": has_quiz,
                "html": md_to_html(md),
                "quiz": quiz,
            }
        )
    payload = {
        "courseTitle": "WireGuard для macOS і MikroTik",
        "courseSubtitle": "Практичний курс: ключі, peers, тунелі, firewall, діагностика",
        "modules": modules,
    }
    out_js = root / "assets" / "js" / "data.js"
    out_js.write_text(
        "window.COURSE_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Wrote {out_js} ({out_js.stat().st_size} bytes), modules={len(modules)}")


if __name__ == "__main__":
    main()
