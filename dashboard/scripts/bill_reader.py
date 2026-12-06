"""Read a bill PDF and say what it is.  Usage: python bill_reader.py file.pdf  -> JSON on stdout.

kind = "inventory" when physical goods were bought (Amazon, any shop), else "expense".
Rules, not an LLM: vendor names first (Meta, Claude, Amazon...), then words in the bill.
Needs a text PDF (pypdf). Scanned/image PDFs return an error, no OCR.
"""
import json
import re
import sys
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
    return "\n".join((p.extract_text() or "") for p in PdfReader(path).pages)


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
    inv = re.search(r"(?:invoice|bill|order|receipt)\s*(?:no\.?|number|#|id)?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-/]{4,})", text, re.I)
    sold = re.search(r"sold by", text, re.I)
    gst = re.search(r"([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z])", text[sold.start():] if sold else text) or re.search(r"([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z])", text)
    paytext = re.sub(r"cash memo|cash on delivery|cash/", "", text, flags=re.I)
    pay = next((p for p, rx in [("upi", r"upi|gpay|phonepe|paytm"), ("credit_card", r"credit card|visa|mastercard"), ("debit_card", r"debit"), ("cash", r"cash"), ("bank_transfer", r"neft|imps|rtgs|bank transfer")] if re.search(rx, paytext, re.I)), "other")
    items = find_items(text)
    total = find_total(text) or sum(i["amount"] for i in items)
    if kind == "inventory" and items:
        title = items[0]["name"] + (f" +{len(items) - 1} more" if len(items) > 1 else "")
    return {
        "kind": kind,
        "title": title,
        "category": category,
        "vendor": find_vendor(text),
        "amount": total,
        "date": find_date(text),
        "reference": inv[1] if inv else "",
        "gstNumber": gst[1] if gst else "",
        "paymentMethod": pay,
        "items": items,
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
            print(json.dumps(analyse(sys.argv[1])))
        except Exception as e:  # unreadable/encrypted pdf
            print(json.dumps({"error": f"Could not read PDF: {e}"}))
