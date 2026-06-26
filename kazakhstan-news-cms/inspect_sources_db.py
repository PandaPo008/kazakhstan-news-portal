import sqlite3, os
path = r'C:\Users\Хамид\OneDrive\Desktop\eknot (2)\eknot\kazakhstan-news-portal\kazakhstan-news-cms\.tmp\data.db'
print('DB exists', os.path.exists(path))
conn = sqlite3.connect(path)
cur = conn.cursor()
print('tables:')
for row in cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"):
    print(row[0])
print('--- sources schema ---')
for row in cur.execute('PRAGMA table_info(sources)'):
    print(row)
print('--- source row id 11 ---')
for row in cur.execute('SELECT * FROM sources WHERE id=11'):
    print(row)
print('--- source row id 9 ---')
for row in cur.execute('SELECT * FROM sources WHERE id=9'):
    print(row)
conn.close()
