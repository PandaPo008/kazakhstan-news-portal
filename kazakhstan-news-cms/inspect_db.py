import sqlite3, os
path = r'C:\Users\Хамид\OneDrive\Desktop\eknot (2)\eknot\kazakhstan-news-portal\kazakhstan-news-cms\.tmp\data.db'
print('DB exists', os.path.exists(path))
conn = sqlite3.connect(path)
cur = conn.cursor()
print('tables:')
for row in cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"):
    print(row[0])
print('--- source schema ---')
for row in cur.execute('PRAGMA table_info(source)'):
    print(row)
print('--- source rows ---')
for row in cur.execute('SELECT * FROM source ORDER BY id LIMIT 20'):
    print(row)
conn.close()
