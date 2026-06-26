import sqlite3, os
path = r'C:\Users\Хамид\OneDrive\Desktop\eknot (2)\eknot\kazakhstan-news-portal\kazakhstan-news-cms\.tmp\data.db'
conn = sqlite3.connect(path)
cur = conn.cursor()
print('Before delete row 10:')
for row in cur.execute('SELECT id, document_id, name, url, type, is_active, source_category, parse_mode, published_at FROM sources WHERE id IN (10,11,12,13,14,15,16,17) ORDER BY id'):
    print(row)
cur.execute('DELETE FROM sources WHERE id = 10')
print('Deleted rows', cur.rowcount)
conn.commit()
print('After delete row 10:')
for row in cur.execute('SELECT id, document_id, name, url, type, is_active, source_category, parse_mode, published_at FROM sources WHERE id IN (10,11,12,13,14,15,16,17) ORDER BY id'):
    print(row)
conn.close()
