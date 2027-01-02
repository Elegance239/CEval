import sqlite3

connection = sqlite3.connect("ratings.sqlite3")

results = connection.execute("""
    SELECT id, output_status, mos, pronunciation, prosody, trial_id, clip_id, prosody_errors, pronunciation_errors
    FROM ratings
    ORDER BY id DESC
    LIMIT 5;
""")

rows = results.fetchall()
connection.close()

for row in rows:
    print(row)