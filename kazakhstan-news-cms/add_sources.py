import sqlite3, time
path = r'C:\Users\Хамид\OneDrive\Desktop\eknot (2)\eknot\kazakhstan-news-portal\kazakhstan-news-cms\.tmp\data.db'
conn = sqlite3.connect(path)
cur = conn.cursor()
now = int(time.time() * 1000)
print('now', now)
# Update existing draft row 11 to Astana Official and publish
cur.execute('''
UPDATE sources SET
    name = ?,
    url = ?,
    type = ?,
    is_active = ?,
    source_category = ?,
    parse_mode = ?,
    description = ?,
    updated_at = ?,
    published_at = ?
WHERE id = ?
''', (
    'Astana Official',
    'https://t.me/s/astanaofficial',
    'telegram',
    1,
    'government',
    'telegram',
    'Astana official Telegram channel',
    now,
    now,
    11,
))
# Insert additional active sources
sources = [
    ('Akimat Astana', 'https://t.me/s/akimat_astana', 'telegram', 1, 'government', 'telegram', 'Akimat Astana Telegram channel'),
    ('Astana City', 'https://t.me/s/astana_city', 'telegram', 1, 'government', 'telegram', 'Astana city Telegram channel'),
    ('Astana Gov', 'https://t.me/s/astana_gov', 'telegram', 1, 'government', 'telegram', 'Astana government Telegram channel'),
]
for name, url, type_, is_active, source_category, parse_mode, description in sources:
    document_id = ''.join(__import__('random').choices('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', k=24))
    cur.execute('''
    INSERT INTO sources (document_id, name, url, type, is_active, description, source_category, parse_mode, created_at, updated_at, published_at, created_by_id, updated_by_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (document_id, name, url, type_, is_active, description, source_category, parse_mode, now, now, now, 2, 2))
conn.commit()
print('updated rows:', cur.rowcount)
print('new max id', cur.execute('SELECT MAX(id) FROM sources').fetchone()[0])
print('affected sources:')
for row in cur.execute("SELECT id, document_id, name, url, type, is_active, source_category, parse_mode, published_at FROM sources WHERE id >= 9 ORDER BY id"):
    print(row)
conn.close()
