"""Build docs/marketing/src/page.html (MubinFlow vs Bayzat and Keka) from compare_rows.py.

Run from the repository root:  python3 docs/marketing/src/build_compare.py
Stops if any code path named for a row is missing. Prints the count and the evidence list.
"""
import html
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import compare_rows as R  # noqa: E402

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.getcwd()
H = html.escape
RETRIEVED = "29 and 30 November 2026"
S1, S2 = (int(x) for x in os.environ.get("SPLITS", "1,7").split(","))  # table groups ending on pages 1 and 2

LABEL = {"ND": "Not documented", "P": "Partial", "Y": "Yes"}
CLS = {"ND": "nd", "P": "pa", "Y": "ye"}


def check_paths():
    bad = []
    rows = list(R.LEAD) + [r for _, g in R.TABLE for r in g]
    for r in rows:
        for p in r["code"]:
            if not os.path.exists(os.path.join(ROOT, p)):
                bad.append((r["key"], p))
    if bad:
        print("MISSING CODE PATHS:", bad)
        sys.exit(1)
    return rows


def vend(v):
    st, note, srcs = v
    refs = ",".join(str(x) for x in srcs)
    n = f" <span class=\"nt\">{H(note)}</span>" if note else ""
    return f"<span class=\"{CLS[st]}\">{LABEL[st]}</span>{n}<sup>{refs}</sup>"


def mark(st):
    return "<span class=\"m b\" title=\"screen and tested server route\"></span>" if st == "B" else "<span class=\"m d\" title=\"screen in the demonstration\"></span>"


def card(i, r):
    return (f"<div class=\"lead\"><div class=\"ln\">{i}</div><div>"
            f"<p class=\"say\"><b>{H(r['feature'])}</b> {mark(r['st'])}</p>"
            f"<p class=\"why\">{H(r['why'])}</p>"
            f"<p class=\"vs\"><span><b>Bayzat</b> {vend(r['b'])}</span><span><b>Keka</b> {vend(r['k'])}</span></p>"
            f"</div></div>")


def table(groups, start):
    out = ["<table><colgroup><col class=\"c1\"><col class=\"c2\"><col class=\"c3\"></colgroup>",
           "<thead><tr><th>What MubinFlow does, and why it matters</th><th>Bayzat public pages</th><th>Keka public pages</th></tr></thead><tbody>"]
    n = start
    for name, rows in groups:
        out.append(f"<tr class=\"g\"><td colspan=\"3\">{H(name)}</td></tr>")
        for r in rows:
            n += 1
            out.append(f"<tr><td><span class=\"rn\">{n}</span>{H(r['feature'])} {mark(r['st'])}<span class=\"wy\"> {H(r['why'])}</span></td><td>{vend(r['b'])}</td><td>{vend(r['k'])}</td></tr>")
    out.append("</tbody></table>")
    return "".join(out), n


def main():
    rows = check_paths()
    total = len(rows)
    cards = "".join(card(i + 1, r) for i, r in enumerate(R.LEAD))
    t0, n0 = table(R.TABLE[:S1], len(R.LEAD))
    t1, n1 = table(R.TABLE[S1:S2], n0)
    t2, n2 = table(R.TABLE[S2:], n1)
    assert n2 == total
    srcs = "".join(f"<li><b>{n}</b> {H(t)}</li>" for n, t in sorted(R.SOURCES))
    nd = sum(1 for r in rows if r["b"][0] == "ND" and r["k"][0] == "ND")
    doc = f"""<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>MubinFlow compared with Bayzat and Keka</title>
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="compare.css"></head><body>

<section class="page" id="p1">
  <div class="top"><img src="wordmark-ink.svg" alt="MubinFlow"><span>Sales sheet &middot; MubinFlow against Bayzat and Keka &middot; public material, {RETRIEVED}</span></div>
  <h1>{total} places MubinFlow goes further than their public pages show</h1>
  <p class="lede">For use in the meeting. Each line is something you can say and defend, with what Bayzat and Keka publish beside it. On {nd} lines neither shows anything; on the rest a nearby capability is stated, and the line says so. Start with the first ten.</p>
  <p class="legend"><b>Not documented</b> means we read the vendor pages named in the source list and found nothing, not that the feature is absent. <b>Partial</b> means a nearby capability is stated. <span class="m b"></span> <b>Built</b>: screen plus a tested server route. <span class="m d"></span> <b>Demo</b>: screen in the demonstration product. All on sample data; no client is live yet.</p>
  <h3>Lead with these ten</h3>
  <div class="leads">{cards}</div>
  <h3 class="h3b">If they say&hellip;</h3>
  <div class="obj">
    <div><b>&ldquo;Bayzat and Keka have a mobile app.&rdquo;</b> True, both do. Ours works on a phone in the browser today; a native app comes later.</div>
    <div><b>&ldquo;Keka is cheaper.&rdquo;</b> This sheet carries no prices and we have not compared them. Ask what their quote includes, then walk the rows below line by line.</div>
    <div><b>&ldquo;Bayzat pays through Lulu and a salary card.&rdquo;</b> True. We produce the bank and salary files and record the bank's result. We do not pay directly today.</div>
    <div><b>&ldquo;They are ISO 27001 and SOC 2.&rdquo;</b> Their pages state it. We have no independent attestation yet; hosting is chosen per client. Offer the controls walk-through.</div>
  </div>
  {t0}
  <div class="foot"><span>Based on public material retrieved {RETRIEVED}; confirm in the demo.</span><span>1 of 3</span></div>
</section>

<section class="page" id="p2">
  <div class="top"><img src="wordmark-ink.svg" alt="MubinFlow"><span>Rows {n0 + 1} to {n1}, by module</span></div>
  {t1}
  <div class="foot"><span>Based on public material retrieved {RETRIEVED}; confirm in the demo.</span><span>2 of 3</span></div>
</section>

<section class="page" id="p3">
  <div class="top"><img src="wordmark-ink.svg" alt="MubinFlow"><span>Rows {n1 + 1} to {n2}, then where they lead</span></div>
  {t2}
  <div class="box"><h3>Where they are ahead or equal</h3>
    <ul>
      <li><b>Native mobile apps:</b> both list one. Ours is phone layouts in the browser.</li>
      <li><b>Bayzat:</b> salary payout through Lulu cash, a MyPay card and earned wage access; a health insurance marketplace; corporate cards; accounts receivable.<sup>1,17</sup></li>
      <li><b>Keka:</b> support for 120+ attendance devices (its claim), and broader recruiting, performance and learning modules.<sup>17</sup></li>
      <li><b>Both:</b> named accounting connectors, AI assistants, Arabic and English, ISO 27001 and SOC 2 statements and thousands of customers (all vendor statements).<sup>1,17</sup></li>
      <li><b>Ours, today:</b> no multi-entity payroll, no direct bank payment (a labelled demo channel only), Arabic wording awaiting native review, not yet live at a client.</li>
    </ul></div>
  <h3 class="h3b">Sources, retrieved {RETRIEVED}</h3>
  <ul class="src">{srcs}</ul>
  <p class="note">Readings of the vendor pages were extracted by tool and checked against our research notes; help-centre bodies behind a login were not read, and a vendor can have a feature we did not see. Statuses show what is documented in public, nothing more.</p>
  <div class="foot"><span>Based on public material retrieved {RETRIEVED}; confirm in the demo.</span><span>3 of 3</span></div>
</section>
</body></html>"""
    open(os.path.join(SRC, "page.html"), "w").write(doc)
    print(f"rows={total} lead={len(R.LEAD)} table={total - len(R.LEAD)} both-not-documented={nd} splits={S1},{S2}")


if __name__ == "__main__":
    main()
