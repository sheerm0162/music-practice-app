"""
Find a chord-page LINK for every song in the playlist (links only - no chords, no lyrics).

1. Search Tab4u. If a result matches the song name + artist -> use it.
2. If not found, search Ultimate Guitar (only "Chords" pages) -> use the best-rated match.
3. If still not found -> no link (the app shows a 🔍 search button instead).

Results are saved to data/song-links.json after every song, so the script can stop
and continue later (songs already checked are skipped).

Run:  python3 tools/find_links.py            (all songs)
      python3 tools/find_links.py --limit 15 (only the first 15 new songs - for testing)
      python3 tools/find_links.py --retry    (second, smarter pass for songs not found:
                                              Hebrew names, better Ultimate Guitar search, covers)
      python3 tools/find_links.py --smart    (ALL steps in order for songs not found – new songs get this
                                              by default: Tab4u, UG, Hebrew names, spelling variants,
                                              loose names, artist's song list, Composer, Nagnu, covers)
"""

import difflib
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAYLIST = ROOT / "data" / "playlist.txt"
CHORDS = ROOT / "data" / "song-chords.json"
OUT = ROOT / "data" / "song-links.json"
WORK = ROOT / "tools" / "song-links.work.json"  # progress while running (not read by the app)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124 Safari/537.36"
}
PAUSE = 1.0  # seconds between requests - be polite to the websites
# Ultimate Guitar's robots.txt disallows /search.php for automatic tools (decision #55) -> off.
UG_SEARCH_ALLOWED = False


def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")


# ---------- Cleaning & comparing names ----------

def clean_title(title):
    """'Wonderwall (Remastered)' -> 'Wonderwall'. Removes (...) [...] and ' - Live' parts.
    Also Hebrew 'live' words without brackets: '(השיר על הארץ (הופעה חיה' -> 'השיר על הארץ'."""
    t = re.sub(r"\(.*?\)|\[.*?\]", " ", title)
    t = re.sub(r"הופעה חיה|בהופעה חיה|לייב", " ", t)
    t = re.sub(r"[()\[\]]", " ", t)          # leftover single brackets
    t = re.sub(r"\s-\s.*$", "", t)            # 'Song - Live at ...'
    # (#160) words with no brackets: 'Savage Remix', 'X Prod. By Triangle', 'שלמים מתוך חזרות למופע'
    t = re.sub(r"\bprod\.?\s+by\b.*$", " ", t, flags=re.I)
    t = re.sub(r"\b(?:remix|rmx|edit|sped up|slowed(?: down)?|reverb)\s*$", " ", t, flags=re.I)
    t = re.sub(r"(?<![\u0590-\u05FF])מתוך\s+(?:חזרות|המופע|ההופעה|הסדרה|הסרט).*$", " ", t)
    return re.sub(r"\s+", " ", t).strip()


JUNK = re.compile(r"\b(feat\.?|ft\.?|with)\s.*$|\b(remaster(ed)?|\d{4}\s*remaster(ed)?|live|remix|radio edit|"
                  r"version|acoustic|single|mono|stereo|mix(ed)?|edit|deluxe|bonus track|"
                  r"הופעה חיה|בהופעה|לייב|רמיקס|גרסה אקוסטית|גרסת)\b", re.I)


def plain_title(title):
    """Keep the words inside brackets, drop the symbols and junk words:
    "I Want You (She's So Heavy)" -> "I Want You She's So Heavy";
    'Wonderwall (Remastered)' -> 'Wonderwall'; 'Song (feat. X)' -> 'Song'."""
    parts = re.split(r"[()\[\]]|\s-\s", title)
    keep = [JUNK.sub("", p).strip(" ,/&") for p in parts]
    return re.sub(r"\s+", " ", " ".join(p for p in keep if p)).strip()


def title_versions(title):
    """Both ways to write a song name: without the brackets' content, and with it."""
    return list(dict.fromkeys(v for v in (clean_title(title), plain_title(title)) if v))


def norm(text):
    """Lowercase, letters/digits only. Hebrew letters are kept."""
    text = text.lower().replace("&", "and")
    return re.sub(r"[^a-z0-9֐-׿]", "", text)


def hebrew_sound(text):
    """Hebrew name by sound, so spelling differences don't matter:
    'שלא יגמר' = 'שלא ייגמר', 'ואלס' = 'ולס', 'מסע ומתן' = 'משא ומתן'.
    Letters that sound the same become one; extra ו / י / א (vowel letters) are dropped (not the first letter)."""
    t = norm(text)
    for a, b in (("ס", "ש"), ("ע", "א"), ("ק", "כ"), ("ט", "ת"), ("ך", "כ"), ("ם", "מ"), ("ן", "נ"), ("ף", "פ"), ("ץ", "צ")):
        t = t.replace(a, b)
    return t[:1] + re.sub(r"[ויא]", "", t[1:]) if t else t


def titles_match(a, b, spelling=True):
    """Same song name? Tries both versions of each name (with / without the brackets' words).
    spelling=False: no Hebrew spelling variants (used when ANY artist is accepted)."""
    for x in title_versions(a):
        for y in title_versions(b):
            x2, y2 = norm(x), norm(y)
            # Allow Hebrew 'ה' (the) at the start: 'גלשן' == 'הגלשן'
            if x2 and (x2 == y2 or x2 == "ה" + y2 or "ה" + x2 == y2):
                return True
            # Hebrew spelling variants (only names long enough to be safe)
            hx, hy = hebrew_sound(x), hebrew_sound(y)
            if spelling and re.search(r"[֐-׿]", x2) and len(hx) >= 4 and hx == hy:
                return True
    return False


# Hebrew letter -> sound, to compare 'דני סנדרסון' with 'Danny Sanderson'
HEB = {"א": "", "ב": "v", "ג": "g", "ד": "d", "ה": "", "ו": "", "ז": "z", "ח": "",
       "ט": "t", "י": "", "כ": "k", "ך": "k", "ל": "l", "מ": "m", "ם": "m", "נ": "n",
       "ן": "n", "ס": "s", "ע": "", "פ": "p", "ף": "f", "צ": "s", "ץ": "s", "ק": "k",
       "ר": "r", "ש": "s", "ת": "t"}


def skeleton(name):
    """Consonant 'skeleton' of a name, so Hebrew and English spellings can be compared.
    'Eifo Hayeled' and 'איפה הילד' -> 'pld'; 'Jane Bordeaux' and "ג'יין בורדו" -> 'gnvrd'."""
    s = "".join(HEB.get(ch, ch) for ch in name.lower())
    for a, b in (("ph", "p"), ("ch", "k"), ("kh", "k"), ("ck", "k"), ("sh", "s"), ("tz", "s"), ("ts", "s"), ("z", "s"),
                 ("b", "v"), ("c", "k"), ("q", "k"), ("f", "p"), ("j", "g"), ("x", "")):
        s = s.replace(a, b)                    # letters that sound alike / Hebrew has one letter for
    s = re.sub(r"[^a-z]", "", s)
    s = re.sub(r"[aeiouyhw]", "", s)          # drop vowels (Hebrew mostly has none)
    return re.sub(r"(.)\1+", r"\1", s)        # 'nn' -> 'n'


FILLER_WORDS = {"the", "of", "and", "a", "של"}  # ignored when comparing names word by word


def words_match(a, b):
    """Every word of the shorter name is in the longer one (by sound, ~similar is OK),
    at least 2 words: 'Idan Rafael Haviv' vs 'עידן חביב' -> True;
    'The Idan Raichel Project' vs 'הפרוייקט של עידן רייכל' -> True."""
    def words(name):
        return [skeleton(w) for w in re.split(r"[\s\-]+", name.lower())
                if w not in FILLER_WORDS and skeleton(w)]
    short, long_ = sorted((words(a), words(b)), key=len)
    close = lambda x, y: x == y or (len(x) >= 3 and difflib.SequenceMatcher(None, x, y).ratio() >= 0.8)
    if len(short) < 2:
        return False
    unused = list(long_)
    for w in short:  # each word may match only ONE word on the other side
        hit = next((l for l in unused if close(w, l)), None)
        if hit is None:
            return False
        unused.remove(hit)
    return True


ARTIST_MIN = 0.8  # how similar artist names must be (0..1). 0.6 let wrong artists through.


def artist_parts(artist):
    """'Paul McCartney & Wings' -> ['Paul McCartney', 'Wings'];
    'דיויד ברוזה ומאיר אריאל' -> ['דיויד ברוזה', 'מאיר אריאל'] (Hebrew 'ו' = 'and');
    'נצ'י נצ' (רביד פלוטניק)' -> ["נצ'י נצ'", 'רביד פלוטניק']"""
    artist = re.sub(r"[()]", ",", artist)
    # (#234) ";" too: Spotify files (TuneMyMusic / Exportify) write "Eminem;Skylar Grey"
    parts = re.split(r"\s*(?:&|,|;|\band\b|feat\.|\bx\b)\s*|\sו(?=\S)", artist)
    return [p.strip() for p in parts if p.strip()] or [artist]


def artist_score(playlist_artist, site_artist):
    """0..1 - how similar two artists are. Both sides can have several artists:
    it's enough that ONE artist on each side matches (best pair wins)."""
    best = 0.0
    # Also compare the full names (e.g. 'Shuki Vedorit' = 'שוקי ודורית' – 'ו' here is part of the name).
    for a in artist_parts(playlist_artist) + [playlist_artist]:
        for b in artist_parts(site_artist) + [site_artist]:
            if (norm(a) and norm(a) == norm(b)) or words_match(a, b):
                return 1.0
            # (#181) very short names in the same alphabet must match exactly: 'BTS' and 'Bush' both become 'vs'
            # (#182) same alphabet: the spelling must also be close (>= 0.6), or 'Claude' = 'Khaled' (both 'kld')
            other_abc = bool(re.search(r"[֐-׿]", a)) != bool(re.search(r"[֐-׿]", b))
            if other_abc or (min(len(skeleton(a)), len(skeleton(b))) >= 3
                             and difflib.SequenceMatcher(None, norm(a), norm(b)).ratio() >= 0.6):
                best = max(best, difflib.SequenceMatcher(None, skeleton(a), skeleton(b)).ratio())
            # (#160) a one-word stage name = the site's first name: 'Akiva' = "עקיבא תורג'מן", 'Eliad' = 'אליעד נחום'
            one, words_b = a.split(), b.split()
            if len(one) == 1 and len(words_b) >= 2 and len(skeleton(one[0])) >= 2 and skeleton(one[0]) == skeleton(words_b[0]):
                best = max(best, 0.85)
    return best


# ---------- Site searches ----------

def tab4u_results(query):
    """Tab4u search results as [(song, artist, url)].
    Names are read from the LINK itself ('5091_מתי_כספי_-_לא_ידעתי_שתלכי_ממני.html'), so a name can never be
    paired with the wrong link. (Bug fixed 2026-11-22: each result has 2 links, only one next to its name –
    reading the names next to the links sometimes gave the NEXT result's link.)"""
    page = fetch("https://www.tab4u.com/resultsSimple?tab=songs&q=" + urllib.parse.quote(query))
    out, seen = [], set()
    for href in re.findall(r'href="(tabs/songs/[^"]+)"', page):
        url = "https://www.tab4u.com/" + html.unescape(href)
        if url in seen:
            continue
        seen.add(url)
        names = tab4u_names_from_url(url)
        if names:
            out.append((names[1], names[0], url))
    return out


def tab4u_names_from_url(url):
    """'.../5091_מתי_כספי_-_לא_ידעתי_שתלכי_ממני.html' -> ('מתי כספי', 'לא ידעתי שתלכי ממני')."""
    slug = html.unescape(urllib.parse.unquote(url.rsplit("/", 1)[-1]))
    m = re.match(r"\d+_(.+?)_-_(.+)\.html$", slug)
    if not m:
        return None
    return m.group(1).replace("_", " ").strip(), m.group(2).replace("_", " ").strip()


def search_tab4u(title, artist):
    """Search Tab4u by song name; keep a result only if the artist matches too."""
    best = None
    for song, site_artist, url in tab4u_results(clean_title(title)):
        href = url
        if not titles_match(title, song):
            continue
        score = artist_score(artist, site_artist)
        if score >= ARTIST_MIN and (best is None or score > best[0]):
            best = (score, href, site_artist)
    if best:
        return {"site": "Tab4u", "url": best[1], "matchedArtist": best[2]}
    return None


def ug_results(query):
    """Raw Ultimate Guitar search results for a query ([] if none)."""
    if not UG_SEARCH_ALLOWED:
        return []
    try:
        page = fetch("https://www.ultimate-guitar.com/search.php?search_type=title&value="
                     + urllib.parse.quote(query))
    except urllib.error.HTTPError as e:
        if e.code == 404:  # Ultimate Guitar answers 404 when there are no results
            return []
        raise
    m = re.search(r'class="js-store" data-content="([^"]+)"', page)
    if not m:
        return []
    data = json.loads(html.unescape(m.group(1)))
    return data.get("store", {}).get("page", {}).get("data", {}).get("results", []) or []


def search_ug(title, artist, query=None, title_only=False):
    """
    Search Ultimate Guitar "Chords" pages. Normally the artist must match.
    title_only=True: accept any artist (for covers – e.g. a TV-show version of a famous song).
    """
    if query is None:
        # UG search gets confused by 'The' (e.g. 'The Beatles') – use the first artist without it.
        first = re.sub(r"^the\s+", "", artist_parts(artist)[0], flags=re.I)
        query = clean_title(title) + " " + first
    good = [r for r in ug_results(query)
            if r.get("type") == "Chords"
            and titles_match(title, r.get("song_name", ""), spelling=not title_only)
            and (title_only or artist_score(artist, r.get("artist_name", "")) >= ARTIST_MIN)]
    if not good:
        return None
    top = max(good, key=lambda r: r.get("votes") or 0)  # most-voted version
    found = {"site": "Ultimate Guitar", "url": top["tab_url"], "matchedArtist": top["artist_name"]}
    if title_only:
        found["titleOnly"] = True  # matched by song name only (probably a cover)
    return found


# Hebrew names for songs whose title is written in English letters in the playlist.
# Tab4u only knows the Hebrew name. (The artist must still match, so a wrong guess just isn't found.)
HEBREW_TITLES = {
    "Achshav Karov": "עכשיו קרוב", "Da'awinim": "דאווינים", "Or": "אור",
    "Avudim Ba Halal": "אבודים בחלל", "Galgal Anak": "גלגל ענק", "Seharhoret": "סחרחורת",
    "Besivuv": "בסיבוב", "Al Ha Rackevet": "על הרכבת", "Meleh HaKita": "מלך הכיתה",
    "Eiromim": "עירומים", "Achshav O Lolam": "עכשיו או לעולם", "Sa": "סע",
    "Lo Kmo Kulam": "לא כמו כולם", "Mechaka": "מחכה", "Brosh": "ברוש", "Achshav": "עכשיו",
    "Hinach Yafah": "הינך יפה", "Ma Ani Nira Lecha": "מה אני נראה לך",
    "Hachi Yafa Ba'olam": "הכי יפה בעולם", "Shuvi El Beyti": "שובי אל ביתי",
    "Ksheat Bocha At Lo Yafa": "כשאת בוכה את לא יפה",
    "Atur Mitzchech Zahav Shachor": "עטור מצחך זהב שחור",
    "Lama Li Lakachat Lalev": "למה לי לקחת ללב", "Kama Tov Shebata Habaita": "כמה טוב שבאת הביתה",
    "Achlom Lanetzach": "אחלום לנצח", "San Diego": "סן דייגו", "Rov Ha'Sha'ot": "רוב השעות",
    "Shoshanim Atzuvot": "שושנים עצובות", "She'eriot Shel Ha'Chaim": "שאריות של החיים",
    "Ba'Layla": "בלילה", "Medabrim Be'sheket": "מדברים בשקט",
    "Mishehu Shomea Oti": "מישהו שומע אותי", "Achshav Tov": "עכשיו טוב",
    "Kmo Kol Yom": "כמו כל יום", "Yachol Lihyiot She'ze Nigmar": "יכול להיות שזה נגמר",
    "Rak Al Telchi": "רק אל תלכי", "Merov Ahava": "מרוב אהבה", "Ilu Tziporim": "אילו ציפורים",
    "Milliard Toim": "מיליארד טועים", "Hazmana Lechatuna": "הזמנה לחתונה",
    "Ani Roe Ota Baderech Lagimnasia": "אני רואה אותה בדרך לגימנסיה",
    "Chalaliyot": "חלליות", "Kacha Ze": "ככה זה", "Nitzotzot": "ניצוצות",
    "Kach Lecha Isha Ubne La Bait": "קח לך אישה ובנה לה בית", "Avshalom": "אבשלום",
    "Sdot Goldberg": "שדות גולדברג", "Perach": "פרח",
    "Basof Mitraglim Lehakol": "בסוף מתרגלים להכל",
    "Shuv Yored Or Chaki Afruri": "שוב יורד אור חאקי אפרורי", "Nifgashnu": "נפגשנו",
    "Zan Nadir": "זן נדיר", "Smartutim": "סמרטוטים", "Hakol Beseder": "הכל בסדר",
    "Dimyon Hofshi": "דמיון חופשי", "Shavir": "שביר", "Monsoon": "מונסון",
}


def hebrew_alternatives(title):
    """Other names to try on Tab4u: Hebrew text in brackets, or a known Hebrew translation."""
    alts = re.findall(r"[\(\[]([^\)\]]*[֐-׿][^\)\]]*)[\)\]]", title)  # 'Hakina (הקנאה)'
    base = clean_title(title)
    # English + Hebrew in one name (no brackets): keep the Hebrew part
    heb_part = " ".join(re.findall(r"[֐-׿][֐-׿'\"׳״\- ]*", base)).strip()
    if heb_part and re.search(r"[a-zA-Z]", base) and heb_part not in alts:
        alts.append(heb_part)
    if base in HEBREW_TITLES:
        alts.append(HEBREW_TITLES[base])
    return alts


def search_variants(title, artist):
    """For names with brackets / ' - ': search with the bracket words kept
    ("I Want You (She's So Heavy)" -> "I Want You She's So Heavy"). Tab4u first, then UG."""
    plain = plain_title(title)
    if plain == clean_title(title):
        return None
    found = search_tab4u(plain, artist)
    time.sleep(PAUSE)
    if not found:
        found = search_ug(plain, artist)
        time.sleep(PAUSE)
    return found


def one_artist(results):
    """{artist: url} -> (artist, url) if exactly ONE artist has the song, else None."""
    return next(iter(results.items())) if len(results) == 1 else None


def search_cover(title, artist):
    """Song name only, any artist (covers, stage names, translated band names).
    Safe rule: accept only if exactly ONE artist on the site has a song with this name.
    Result is marked cover=True -> the app shows 🎤 'other version' so the user can check it."""
    name = clean_title(title)
    same = {}
    for song, site_artist, url in tab4u_results(name):
        if titles_match(title, song):  # spelling variants OK here – the "only ONE artist" rule keeps it safe
            same.setdefault(site_artist, url)
    time.sleep(PAUSE)
    hit = one_artist(same)
    if hit:
        return {"site": "Tab4u", "url": hit[1], "matchedArtist": hit[0], "cover": True}
    if same:  # several artists on Tab4u -> not safe, don't try UG either
        return None
    best = {}  # artist -> (url, votes): the most-voted Chords page per artist
    for r in ug_results(name):
        if r.get("type") == "Chords" and titles_match(title, r.get("song_name", ""), spelling=False):
            a, v = r["artist_name"], r.get("votes") or 0
            if a not in best or v > best[a][1]:
                best[a] = (r["tab_url"], v)
    time.sleep(PAUSE)
    hit = one_artist({a: u for a, (u, v) in best.items()})
    if hit:
        return {"site": "Ultimate Guitar", "url": hit[1], "matchedArtist": hit[0], "cover": True}
    return None


NUMBER_WORDS = {"אחת": "1", "אחד": "1", "שתיים": "2", "שניים": "2", "שלוש": "3", "ארבע": "4", "חמש": "5",
                "שש": "6", "שבע": "7", "שמונה": "8", "תשע": "9", "עשר": "10", "one": "1", "two": "2",
                "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10"}

# Wrong matches Sheer found – never use these links again.
BLOCKED = {
    "Once Upon a Time|Mariahlynn": "marlango",  # Marlango sounds like Mariahlynn, but it's another artist
    # Checked by Sheer 2026-11-22: same name, different song (no right page exists)
    "Run the World (Girls)|Beyoncé": "dayglow",
    "Don't Rush (feat. Headie One)|Young T & Bugsey": "kelly-clarkson",
    "לא יוצא למסיבות|Mergui": "73657_",
    "איידשע ראסטה מאן|Ravid Plotnik": "312_",  # Ehud Banai original – Sheer: not the same (2026-11-22)
}


def with_digits(text):
    """'שיר מספר שמונה' -> 'שיר מספר 8'"""
    return " ".join(NUMBER_WORDS.get(w.lower(), w) for w in text.split())


def search_loose(title, artist):
    """Artist MUST match; song name only ALMOST the same (≥0.8): 'תסלחי' = 'תסלחי לי', '8' = 'שמונה'.
    UG is searched by song name ONLY (UG finds nothing for 'song + artist' – that's why September was missed)."""
    key = title + "|" + artist
    score = lambda a, b: max(loose_title_score(a, b), loose_title_score(with_digits(a), with_digits(b)))
    best = None
    for q in [clean_title(title)] + hebrew_alternatives(title):
        results = tab4u_results(q)
        time.sleep(PAUSE)
        for song, site_artist, url in results:
            sc = score(q, song)
            if artist_score(artist, site_artist) >= ARTIST_MIN and sc >= 0.8 and (best is None or sc > best[0]):
                best = (sc, {"site": "Tab4u", "url": url,
                             "matchedArtist": site_artist, "matchedTitle": song})
    if best is None and not re.search(r"[֐-׿]", title):
        for r in ug_results(clean_title(title)):
            if r.get("type") != "Chords":
                continue
            sc, votes = score(title, r.get("song_name", "")), r.get("votes") or 0
            if (artist_score(artist, r.get("artist_name", "")) >= ARTIST_MIN and sc >= 0.8
                    and (best is None or (sc, votes) > (best[0], best[2]))):
                best = (sc, {"site": "Ultimate Guitar", "url": r["tab_url"], "matchedArtist": r["artist_name"],
                             "matchedTitle": r["song_name"]}, votes)
        time.sleep(PAUSE)
    if best and BLOCKED.get(key, "\0") in best[1]["url"].lower():
        return None
    return best[1] if best else None


def search_again(title, artist):
    """Second, smarter search for songs that weren't found the first time."""
    # 1. Tab4u with the Hebrew name
    for alt in hebrew_alternatives(title):
        found = search_tab4u(alt, artist)
        time.sleep(PAUSE)
        if found:
            return found
    # 2. Ultimate Guitar with a better query (no 'The', first artist only)
    found = search_ug(title, artist)
    time.sleep(PAUSE)
    if found:
        return found
    # 3. Ultimate Guitar by song name only, any artist – ONLY for clear cover versions
    #    (TV show 'הכוכב הבא' or 'cover' in the title). For other songs this matched
    #    wrong songs with the same name (e.g. Beatles 'I Want You' -> Bob Dylan 'I Want You').
    is_cover = "הכוכב הבא" in artist or "cover" in title.lower()
    if is_cover and not re.search(r"[֐-׿]", clean_title(title)):
        found = search_ug(title, artist, query=clean_title(title), title_only=True)
        time.sleep(PAUSE)
    return found


# ---------- Deep search: through the artist's song list ----------

ARTIST_PAGES = {}  # cache: artist name -> [(song name, url)] so each artist page is read once


def tab4u_artist_names(artist, links):
    """Possible Tab4u names for a playlist artist: names Tab4u used for this artist's
    songs we already found (e.g. 'Jane Bordeaux' -> "ג'יין בורדו"), then the names as written."""
    seen = {}
    for key, v in links.items():
        if v.get("site") == "Tab4u" and v.get("matchedArtist") and key.split("|", 1)[1] == artist:
            seen[v["matchedArtist"]] = seen.get(v["matchedArtist"], 0) + 1
    names = sorted(seen, key=seen.get, reverse=True)
    # Also any Tab4u artist name we know that matches by sound – e.g. songs found for
    # 'Idan Raichel' give 'הפרוייקט של עידן רייכל', which also fits 'The Idan Raichel Project'.
    others = {v["matchedArtist"] for v in links.values() if v.get("site") == "Tab4u" and v.get("matchedArtist")}
    similar = sorted((n for n in others if n not in names and artist_score(artist, n) >= ARTIST_MIN),
                     key=lambda n: -artist_score(artist, n))
    names += similar
    return names + [a for a in artist_parts(artist) if a not in names]


def tab4u_artist_url(name, known_song_url=None):
    """Find the artist page. Best way: the artist link on a song page we already found
    (Tab4u's artist search fails for some full names, e.g. 'מרסדס בנד').
    Fallback: artist search with the full name, then with the first word only."""
    if known_song_url:
        page = fetch(known_song_url)
        time.sleep(PAUSE)
        m = re.search(r'href="(?:\.\./|/)?(?:tabs/)?(artists/[^"]+)"', page)
        if m:
            return "https://www.tab4u.com/tabs/" + html.unescape(m.group(1))
    for q in dict.fromkeys([name, name.split()[0]]):
        page = fetch("https://www.tab4u.com/resultsSimple?tab=artists&q=" + urllib.parse.quote(q))
        time.sleep(PAUSE)
        for href in re.findall(r'href="(tabs/artists/[^"]+)"', page):
            # the artist name is in the link – make sure it's the right artist
            link_name = urllib.parse.unquote(html.unescape(href)).split("_", 1)[-1].replace(".html", "").replace("_", " ")
            if artist_score(name, link_name) >= ARTIST_MIN:
                return "https://www.tab4u.com/" + html.unescape(href)
    return None


def tab4u_artist_songs(name, known_song_url=None):
    """All songs on the Tab4u artist page for this name ([] if no artist page)."""
    if name in ARTIST_PAGES:
        return ARTIST_PAGES[name]
    songs = []
    art_url = tab4u_artist_url(name, known_song_url)
    if art_url:
        page = fetch(art_url)
        time.sleep(PAUSE)
        for href, song in re.findall(
                r'href="\.\./songs/([^"]+)"[^>]*>\s*<span class=\'songNameInArtList\'>(.*?)</span>', page):
            songs.append((html.unescape(song).strip(), "https://www.tab4u.com/tabs/songs/" + html.unescape(href)))
    ARTIST_PAGES[name] = songs
    return songs


def loose_title_score(a, b):
    """0..1 - loose name match. Tries both versions of each name (with / without brackets)."""
    return max(_loose_score(x, y) for x in title_versions(a) or [a] for y in title_versions(b) or [b])


def _loose_score(a, b):
    """0..1 - loose name match: 'איך אפשר' vs 'איך אפשר שלא' -> high."""
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    short, long_ = sorted((a, b), key=len)
    if len(short) < 4:  # very short names ('Or', 'אור') must match exactly
        return 0.0
    if long_.startswith(short):  # one name is the start of the other
        return 0.9
    heb = lambda s: bool(re.search(r"[֐-׿]", s))
    if heb(a) != heb(b):
        # One name in English letters, one in Hebrew: compare by sound
        # ('Achshav Karov' vs 'עכשיו קרוב'). Needs enough sounds to be safe.
        sa, sb = skeleton(a), skeleton(b)
        if min(len(sa), len(sb)) < 4:
            return 0.0
        return difflib.SequenceMatcher(None, sa, sb).ratio()
    return difflib.SequenceMatcher(None, a, b).ratio()


def search_deep(title, artist, links):
    """Look for the song in the artist's full song list on Tab4u, with a loose name match."""
    names_to_try = [title] + hebrew_alternatives(title)
    for tab4u_name in tab4u_artist_names(artist, links)[:2]:
        # a song of this artist we already found -> its page links to the artist page
        known = next((v["url"] for v in links.values()
                      if v.get("site") == "Tab4u" and v.get("matchedArtist") == tab4u_name and v.get("url")), None)
        best = None
        for song, url in tab4u_artist_songs(tab4u_name, known):
            score = max(loose_title_score(t, song) for t in names_to_try)
            if score >= 0.8 and (best is None or score > best[0]):
                best = (score, song, url)
        if best:
            return {"site": "Tab4u", "url": best[2], "matchedArtist": tab4u_name,
                    "matchedTitle": best[1]}
    return None


# ---------- Added 2026-11-22 (from the manual deep search) ----------

def search_composer(title, composer):
    """Covers: the chord page is often under the ORIGINAL artist or the songwriter.
    Search the song name and accept a result whose artist matches the playlist's Composer column.
    Marked cover=True (🎤) so the user can check it."""
    for name in artist_parts(composer)[:3]:
        if not name.strip():
            continue
        for q in [clean_title(title)] + hebrew_alternatives(title):
            for song, site_artist, url in tab4u_results(q):
                if titles_match(q, song) and artist_score(name, site_artist) >= ARTIST_MIN:
                    return {"site": "Tab4u", "url": url, "matchedArtist": site_artist, "cover": True, "byComposer": True}
            time.sleep(PAUSE)
    return None


def search_nagnu(title, artist):
    """Nagnu (3rd site, Israeli). Its search runs in the browser, but its pages have a fixed address:
    /אומנים/<artist>/<song>/אקורדים. We try that address for Hebrew names. LINK ONLY – the chords
    on Nagnu load with JavaScript, so the chord names can't be read automatically (yet)."""
    names = [t for t in [clean_title(title)] + hebrew_alternatives(title) if re.search(r"[֐-׿]", t)]
    artists = [a for a in artist_parts(artist) + [artist] if re.search(r"[֐-׿]", a)]
    for a in dict.fromkeys(artists):
        for t in dict.fromkeys(names):
            path = "/אומנים/" + a.replace(" ", "_") + "/" + t.replace(" ", "_") + "/אקורדים"
            url = "https://www.nagnu.co.il" + urllib.parse.quote(path)
            try:
                page = fetch(url)
            except Exception:
                page = ""
            time.sleep(PAUSE)
            if t.split()[0] in page:
                return {"site": "Nagnu", "url": url, "matchedArtist": a, "linkOnly": True}
    return None


# Genres that are usually not played on guitar. Only a HINT – the app may suggest it, the user decides.
NOT_GUITAR_GENRES = {"hip-hop/rap", "hip-hop", "rap", "dance", "electronic", "house", "techno", "trance", "edm"}


def genre_hint(genre):
    return (genre or "").strip().lower() in NOT_GUITAR_GENRES


def search_smart(title, artist, composer, links):
    """Every search step in order, from the safest to the loosest. Used for a NEW playlist,
    so it gets the deepest search from the start (decision #38)."""
    steps = [
        lambda: search_tab4u(title, artist),
        lambda: search_ug(title, artist),
        lambda: next((f for alt in hebrew_alternatives(title) if (f := search_tab4u(alt, artist))), None),
        lambda: search_variants(title, artist),
        lambda: search_loose(title, artist),
        lambda: search_deep(title, artist, links),
        lambda: search_composer(title, composer) if composer else None,
        lambda: search_nagnu(title, artist),
        lambda: search_cover(title, artist),
    ]
    key = title + "|" + artist
    for step in steps:
        found = step()
        time.sleep(PAUSE)
        if found and BLOCKED.get(key, "\0") in found["url"].lower():
            found = None
        if found:
            return found
    return None


# ---------- Main ----------

def read_playlist():
    text = PLAYLIST.read_text(encoding="utf-8-sig")
    lines = [l for l in re.split(r"\r\n|\r|\n", text) if l.strip()]
    header = lines[0].split("\t")
    name_i, artist_i = header.index("Name"), header.index("Artist")
    col = lambda cols, name: cols[header.index(name)] if name in header and header.index(name) < len(cols) else ""
    songs, seen = [], set()
    for line in lines[1:]:
        cols = line.split("\t")
        key = cols[name_i] + "|" + cols[artist_i]
        if key not in seen:
            seen.add(key)
            songs.append((cols[name_i], cols[artist_i]))
            EXTRA[key] = {"composer": col(cols, "Composer"), "genre": col(cols, "Genre")}
    return songs


EXTRA = {}  # "title|artist" -> {composer, genre} (filled by read_playlist)


def main():
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    links = json.loads(OUT.read_text()) if OUT.exists() else {}

    # Songs we already have a checked link for (from song-chords.json) - no need to search.
    for s in json.loads(CHORDS.read_text())["songs"]:
        if s.get("url"):
            links[s["title"] + "|" + s["artist"]] = {"site": "Tab4u", "url": s["url"], "checked": True}

    # Progress is saved to a work file while running; the app's file is updated only at the end
    # (otherwise the app reloads after every song).
    if WORK.exists():
        links.update(json.loads(WORK.read_text()))

    retry = "--retry" in sys.argv  # second pass: only songs that weren't found before
    deep = "--deep" in sys.argv    # third pass: through the artist's song list on Tab4u
    variants = "--variants" in sys.argv  # 4th pass: names with brackets, bracket words kept
    covers = "--covers" in sys.argv      # 5th pass: song name only, any artist (marked 🎤)
    loose = "--loose" in sys.argv        # 6th pass: artist must match, song name almost the same
    smart = "--smart" in sys.argv        # all steps in order, for songs not found (new songs always get it)
    if smart:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("smartTried")]
    elif loose:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("looseTried")]
    elif covers:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("coversTried")]
    elif variants:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("variantsTried")
                and plain_title(t) != clean_title(t)]
    elif deep:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("deepTried")]
    elif retry:
        todo = [(t, a) for t, a in read_playlist()
                if t + "|" + a in links and not links[t + "|" + a]["url"]
                and not links[t + "|" + a].get("retried")]
    else:
        todo = [(t, a) for t, a in read_playlist() if t + "|" + a not in links]
    if limit:
        todo = todo[:limit]
    print(f"{len(todo)} songs to search" + (" (second pass)" if retry else ""))

    for i, (title, artist) in enumerate(todo, 1):
        key = title + "|" + artist
        found = None
        try:
            if smart or not (loose or covers or variants or deep or retry):
                found = search_smart(title, artist, EXTRA.get(key, {}).get("composer"), links)
            elif loose:
                found = search_loose(title, artist)
            elif covers:
                found = search_cover(title, artist)
            elif variants:
                found = search_variants(title, artist)
            elif deep:
                found = search_deep(title, artist, links)
            elif retry:
                found = search_again(title, artist)
        except Exception as e:  # network error etc. - skip this song, try again next run
            print(f"  ! error for {title}: {e}")
            continue
        if not found:  # keep the flags of earlier passes, add this pass's flag
            found_none = dict(links.get(key) or {}, site=None, url=None)
            if retry or deep:
                found_none["retried"] = True
            if deep:
                found_none["deepTried"] = True
            if variants:
                found_none["variantsTried"] = True
            if covers:
                found_none["coversTried"] = True
            if loose:
                found_none["looseTried"] = True
            found_none["smartTried"] = True if smart or not (loose or covers or variants or deep or retry) else found_none.get("smartTried")
            if genre_hint(EXTRA.get(key, {}).get("genre")):
                found_none["maybeNotGuitar"] = True  # hint only (rap / dance / electronic)
        links[key] = found or found_none
        WORK.write_text(json.dumps(links, ensure_ascii=False, indent=1))
        mark = f"{found['site']:<15}" if found else "not found      "
        extra = (f"  ({found['matchedArtist']}{', song name only' if found.get('titleOnly') else ''}"
                 f"{' 🎤' if found.get('cover') else ''}"
                 f"{' – ' + found['matchedTitle'] if found.get('matchedTitle') else ''})") if found else ""
        print(f"[{i}/{len(todo)}] {mark} {title} – {artist}{extra}")

    OUT.write_text(json.dumps(links, ensure_ascii=False, indent=1))
    if WORK.exists():
        WORK.unlink()

    total = len(links)
    by_site = {}
    for v in links.values():
        by_site[v["site"] or "not found"] = by_site.get(v["site"] or "not found", 0) + 1
    print("\nDone.", total, "songs:", by_site)


if __name__ == "__main__":
    main()
