"""Read a bill PDF and say what it is.  Usage: python bill_reader.py file.pdf  -> JSON on stdout.

kind = "inventory" when physical goods were bought (Amazon, any shop), else "expense".
Rules, not an LLM: vendor names first (Meta, Claude, Amazon...), then words in the bill.
Needs a text PDF (pypdf). Scanned/image PDFs return an error, no OCR.
"""
import base64
import json
import os
import re
import sys
import urllib.request
from datetime import datetime

from pypdf import PdfReader

# (category, title, regex on the whole bill). First match wins, specific vendors before generic words.
VENDORS = [
    ("marketing", "Meta Ads", r"meta platforms|facebook ireland|facebook india|fb ads|meta ads|instagram"),
    ("marketing", "Google Ads", r"google ads|google asia pacific|adwords"),
    ("software", "Claude AI subscription", r"anthropic|claude\.ai|\bclaude\b"),
    ("software", "ChatGPT subscription", r"openai|chatgpt"),
    ("software", "Adobe subscription", r"adobe"),
    ("software", "Canva subscription", r"canva"),
    ("software", "Figma subscription", r"figma"),
    ("software", "GitHub subscription", r"github"),
    ("software", "Hosting / domain", r"godaddy|hostinger|namecheap|bigrock|aws|amazon web services|digitalocean|vercel|cloudflare|google workspace|google cloud|firebase"),
    ("utilities", "Internet / phone bill", r"airtel|jio|vodafone|\bvi\b|bsnl|act fibernet|broadband|electricity|power bill"),
    ("travel", "Travel", r"uber|\bola\b|rapido|makemytrip|irctc|indigo|redbus|petrol|diesel|fuel"),
    ("food", "Food", r"zomato|swiggy|restaurant|cafe|pizza"),
]
# stores that sell goods: bill from here is inventory unless it is clearly something else
SHOPS = r"amazon|flipkart|meesho|myntra|croma|reliance digital|vijay sales|ikea|decathlon|bigbasket|blinkit|dmart|d-mart|indiamart|moglix|ubuy"
GOODS_WORDS = r"qty|quantity|hsn|pcs|nos\b|units?\b|shipping address|sold by|order id|order number|items? total"
OTHER = [
    ("equipment", r"laptop|computer|monitor|keyboard|mouse|printer|camera|router|\bssd\b|\bram\b|charger|tripod|microphone|\bups\b"),
    ("legal", r"legal|lawyer|\bca fee|chartered|trademark|notary|compliance"),
    ("office", r"rent|furniture|chair|stationery|cleaning|maintenance"),
    ("freelancer", r"freelanc|consultan|contractor"),
]


def read_text(path):
    return "\n".join((p.extract_text() or "") for p in PdfReader(path).pages).replace("\x00", "-")


def num(s):
    try:
        return float(re.sub(r"[^\d.]", "", s.replace(",", "")))
    except ValueError:
        return 0.0


def find_total(text):
    # last amount on the last "total"-type line; tax-invoice rows read "TOTAL: <tax> <total>"
    vals = []
    for line in text.splitlines():
        if re.search(r"grand\s*total|total\s*amount|amount\s*(?:due|payable|paid)|invoice\s*total|net\s*payable|total\s*due|\btotal\b", line, re.I) and not re.search(r"in words", line, re.I):
            nums = re.findall(r"([\d,]+(?:\.\d{1,2})?)", line)
            nums = [num(n) for n in nums if num(n) > 0]
            if nums:
                vals.append(nums[-1])
    return vals[-1] if vals else 0.0


def find_date(text):
    m = re.search(r"(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})", text)  # Indian day-first
    if m:
        d, mo, y = map(int, m.groups())
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y}-{mo:02d}-{d:02d}"
    m = re.search(r"(\d{1,2})\s+([A-Za-z]{3,9})[a-z]*\.?,?\s+(\d{4})", text)
    if m:
        for fmt in ("%d %b %Y", "%d %B %Y"):
            try:
                return datetime.strptime(f"{m[1]} {m[2][:3] if fmt == '%d %b %Y' else m[2]} {m[3]}", fmt).strftime("%Y-%m-%d")
            except ValueError:
                pass
    m = re.search(r"([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})", text)  # "Nov 5, 2026"
    if m:
        try:
            return datetime.strptime(f"{m[1][:3]} {m[2]} {m[3]}", "%b %d %Y").strftime("%Y-%m-%d")
        except ValueError:
            pass
    return datetime.now().strftime("%Y-%m-%d")


def find_items(text):
    """Lines that end in an amount and start with a name, with an optional qty. Best effort."""
    items = []
    lines = text.splitlines()
    # tax-invoice table: description lines, then "unit disc qty net rate% TYPE tax total"
    row = re.compile(r"^\W?[\d,]+\.\d{2}\s+-?\W?[\d,]+\.\d{2}\s+(\d+)\s+\W?[\d,]+\.\d{2}\s+\d+%\s+\w+\s+\W?[\d,]+\.\d{2}\s+\W?([\d,]+\.\d{2})\s*$")
    for k, line in enumerate(lines):
        m = row.match(line.strip())
        if not m:
            continue
        desc = []
        for prev in reversed(lines[:k]):
            desc.insert(0, prev.strip())
            if re.match(r"^\d+\s+\S", prev.strip()):
                break
        name = re.sub(r"^\d+\s+", "", " ".join(desc))
        name = re.sub(r"HSN:\s*\d+", "", name)
        name = re.split(r"\s\|\s|,", name)[0].strip()[:80]
        if name:
            items.append({"name": name, "qty": int(m[1]), "amount": num(m[2])})
    if items:
        return items
    for line in lines:
        m = re.match(r"^\s*(?:\d+[.)]?\s+)?([A-Za-z][^\d₹]{3,70}?)\s+(?:(\d{1,4})\s+(?:pcs|nos|units?|qty)?\s*)?(?:rs\.?|inr|₹)?\s*([\d,]+\.\d{2})\s*$", line, re.I)
        if m and not re.search(r"total|tax|gst|cgst|sgst|igst|discount|shipping|balance|paid|due", m[1], re.I):
            items.append({"name": m[1].strip(), "qty": int(m[2]) if m[2] else None, "amount": num(m[3])})
    return items[:40]


def classify(text):
    low = text.lower()
    for cat, title, rx in VENDORS:
        if re.search(rx, low):
            return "expense", cat, title
    shop = re.search(SHOPS, low)
    if shop or len(re.findall(GOODS_WORDS, low)) >= 3:
        # a laptop bought on Amazon is still stock you hold; user decides in the review table
        return "inventory", "inventory", f"Purchase from {shop[0].title()}" if shop else "Goods purchase"
    for cat, rx in OTHER:
        if re.search(rx, low):
            return "expense", cat, cat.title() + " bill"
    return "expense", "miscellaneous", "Bill"


def find_vendor(text):
    m = re.search(r"sold by\s*:?\s*\n+\s*[*\s]*([^\n*]{3,60})", text, re.I)
    if m:
        return m[1].strip(" .,-")
    head = re.split(r"bill(?:ed)? to|billing address|ship(?:ped)? to", text, flags=re.I)[0]
    for l in head.splitlines():
        l = l.strip()
        if re.search(r"\b(pbc|inc\.?|llc|llp|ltd\.?|limited|pvt\.?|private|corp\w*|gmbh|platforms|technologies|solutions)\b", l, re.I) and not re.search(r"\d.*\bdue\b|invoice", l, re.I):
            return l.strip(" .,-")[:60]
    m = re.search(r"(?:sold by|billed by|from|vendor|seller|supplier)\s*[:\-]?\s*([A-Z][\w &.,'-]{2,50})", text, re.I)
    if m:
        return m[1].strip(" .,-")
    first = next((l.strip() for l in text.splitlines() if len(l.strip()) > 3), "")
    return first[:60]


def analyse(path):
    text = read_text(path)
    if len(text.strip()) < 20:
        return {"error": "No text in this PDF (scanned image?). Enter it manually."}
    kind, category, title = classify(text)
    vendor = find_vendor(text)
    inv = re.search(r"(?:invoice|bill|order|receipt)\s*(?:no\.?|number|#|id)?\s*[:#\-]?\s*((?=[A-Z0-9\-/]*\d)[A-Z0-9][A-Z0-9\-/]{3,})", text, re.I)
    sold = re.search(r"sold by", text, re.I)
    gst = re.search(r"([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z])", text[sold.start():] if sold else text) or re.search(r"([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z])", text)
    paytext = re.sub(r"cash memo|cash on delivery|cash/", "", text, flags=re.I)
    pay = next((p for p, rx in [("upi", r"upi|gpay|phonepe|paytm"), ("credit_card", r"credit card|visa|mastercard"), ("debit_card", r"debit"), ("cash", r"cash"), ("bank_transfer", r"neft|imps|rtgs|bank transfer")] if re.search(rx, paytext, re.I)), "other")
    items = find_items(text)
    total = find_total(text) or sum(i["amount"] for i in items)
    note = ""
    if re.search(r"\bUSD\b|\$\s?\d", text):  # dollar bill (Claude, Meta ads...): store INR
        rate = float(os.environ.get("USD_INR", "88"))
        note = f"Billed USD {total:.2f}, converted at {rate:g} INR/USD (check the rate). "
        total = round(total * rate, 2)
        items = []  # line amounts are in USD; the total is enough
    if kind == "inventory" and items:
        title = items[0]["name"] + (f" +{len(items) - 1} more" if len(items) > 1 else "")
    return {
        "kind": kind,
        "title": title,
        "category": category,
        "vendor": vendor,
        "amount": total,
        "date": find_date(text),
        "reference": inv[1] if inv else "",
        "gstNumber": gst[1] if gst else "",
        "paymentMethod": pay,
        "items": items,
        "note": note + f"{title} from {vendor}" + (f", invoice {inv[1]}" if inv else ""),
    }


CATS = {"salary", "inventory", "office", "software", "marketing", "utilities", "travel", "equipment", "freelancer", "legal", "food", "miscellaneous"}
PROMPT = ("This is a payment screenshot (UPI / bank / card). Return JSON only: "
          '{"payee": who was paid, "purpose": why / the remark or note shown, "amount": number in INR, '
          '"date": "YYYY-MM-DD" or "", "reference": UTR / transaction id or "", '
          '"paymentMethod": one of upi|credit_card|debit_card|bank_transfer|cash|other, '
          '"category": one of salary|inventory|office|software|marketing|utilities|travel|equipment|freelancer|legal|food|miscellaneous}')


def analyse_image(path):
    key = os.environ.get("GOOGLE_GENAI_API_KEY") or os.environ.get("GEMINI_API_KEY")
    if not key:
        return {"error": "Screenshot reading needs GOOGLE_GENAI_API_KEY on the server."}
    mime = {"png": "image/png", "webp": "image/webp"}.get(path.rsplit(".", 1)[-1].lower(), "image/jpeg")
    with open(path, "rb") as fh:
        data = base64.b64encode(fh.read()).decode()
    body = {
        "contents": [{"parts": [{"text": PROMPT}, {"inline_data": {"mime_type": mime, "data": data}}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash')}:generateContent",
        json.dumps(body).encode(),
        {"Content-Type": "application/json", "x-goog-api-key": key},
    )
    r = json.load(urllib.request.urlopen(req, timeout=40))
    d = json.loads(r["candidates"][0]["content"]["parts"][0]["text"])
    if isinstance(d, list):
        d = d[0]
    payee, why = str(d.get("payee") or "").strip(), str(d.get("purpose") or "").strip()
    cat = d.get("category") if d.get("category") in CATS else classify(f"{payee} {why}")[1]
    return {
        "kind": "inventory" if cat == "inventory" else "expense",
        "title": why or f"Payment to {payee}",
        "category": cat,
        "vendor": payee,
        "amount": num(str(d.get("amount") or 0)),
        "date": d.get("date") or datetime.now().strftime("%Y-%m-%d"),
        "reference": str(d.get("reference") or ""),
        "gstNumber": "",
        "paymentMethod": d.get("paymentMethod") or "other",
        "items": [],
        "note": f"Paid to {payee}" + (f" for {why}" if why else "") + " (from payment screenshot)",
    }


def demo():
    assert classify("Invoice\nMeta Platforms Ireland\nAd spend")[1] == "marketing"
    assert classify("Anthropic, PBC  Claude Pro")[2] == "Claude AI subscription"
    assert classify("Sold by: ABC\nAmazon.in Order ID 123\nQty 1")[0] == "inventory"
    assert find_total("Subtotal 100\nGrand Total: Rs. 1,180.00") == 1180.0
    assert find_date("Date: 05/11/2026") == "2026-11-05"
    print("ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--demo"]:
        demo()
    else:
        try:
            f = sys.argv[1]
            print(json.dumps(analyse(f) if f.lower().endswith(".pdf") else analyse_image(f)))
        except Exception as e:  # unreadable/encrypted pdf
            print(json.dumps({"error": f"Could not read PDF: {e}"}))
