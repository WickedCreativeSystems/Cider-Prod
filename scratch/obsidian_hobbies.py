"""Which hobbies show up in Obsidian's community plugin directory, and how many downloads they draw.
Reads the two public files from github.com/obsidianmd/obsidian-releases (pass their paths).
Matching is by words in each plugin's name and description, so a count is a rough count.
Usage: python3 -I scratch/obsidian_hobbies.py plugins.json stats.json"""
import json, re, sys, statistics
p = json.load(open(sys.argv[1])); s = json.load(open(sys.argv[2]))
H = {
 "tabletop RPG (cider3's)": r"\b(ttrpg|rpg|d&d|dnd|dungeons?|fantasy statblock|initiative|dice|game master|\bgm\b|pathfinder|campaign|5e|oracle|hex ?crawl)\b",
 "fiction writing": r"\b(novel|fiction|manuscript|screenplay|screenwriting|worldbuilding|story ?writing|chapters?|longform|fountain)\b",
 "books / reading": r"\b(goodreads|book ?tracker|reading list|bookshelf|books? (?:i|you) read|kindle|calibre|isbn|book notes?)\b",
 "music": r"\b(guitar|chords?|guitar tabs?|tablature|sheet music|abc ?notation|musicxml|midi|lilypond|music theory|piano|setlist)\b",
 "chess / go / board games": r"\b(chess|pgn|\bgo game|sgf|board ?games?)\b",
 "language learning": r"\b(language learning|vocabulary|flashcards?|anki|spaced repetition|kanji|japanese|chinese characters|hanzi)\b",
 "genealogy / family tree": r"\b(genealogy|family tree|ancestors?|gedcom)\b",
 "cooking / recipes": r"\b(recipes?|cooking|cookbook|meal ?plan|ingredients?)\b",
 "gardening / plants": r"\b(gardening|plants?|seeds?|harvest|houseplants?)\b",
 "fitness / workouts": r"\b(workouts?|fitness|gym|exercises?|running log|strava|lifting)\b",
 "movies / TV / games tracking": r"\b(movies?|films?|tv shows?|imdb|tmdb|letterboxd|trakt|steam|video games?|anime|manga|myanimelist)\b",
 "astrology / tarot": r"\b(astrology|tarot|horoscope|natal chart|zodiac)\b",
 "astronomy / stargazing": r"\b(astronomy|stargazing|telescope|constellations?)\b",
 "photography": r"\b(photography|exif|lightroom|darkroom)\b",
 "birding / nature": r"\b(birding|birds?|ebird|wildlife|inaturalist)\b",
 "knitting / crafts": r"\b(knit(ting)?|crochet|sewing|quilt(ing)?|ravelry|cross.?stitch)\b",
 "collecting": r"\b(collection tracker|collectibles?|comics?|stamps?|coins?|trading cards?|lego|vinyl|records collection|discogs)\b",
 "travel": r"\b(travel|trips?|itinerar(y|ies))\b",
 "journaling / habits": r"\b(journal(ing)?|habits?|mood tracker|gratitude)\b",
}
rows = []
for name, rx in H.items():
    r = re.compile(rx, re.I); hits = []
    for x in p:
        if r.search(f"{x.get('name','')} {x.get('description','')}"):
            hits.append((s.get(x["id"], {}).get("downloads", 0), x["name"]))
    hits.sort(reverse=True); d = [h[0] for h in hits]
    rows.append((sum(d), name, len(hits), int(statistics.median(d)) if d else 0, hits[:4]))
rows.sort(reverse=True)
for tot, name, n, med, top in rows:
    print(f"{name:32} plugins {n:4}  downloads {tot:>10,}  median {med:>7,}")
    print("    top: " + "; ".join(f"{t[1]} {t[0]:,}" for t in top))
