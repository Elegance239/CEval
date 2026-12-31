import sqlite3

query = """
    CREATE TABLE IF NOT EXISTS ratings(
    id INTEGER PRIMARY KEY,
    output_status TEXT NOT NULL,
    mos INTEGER,
    pronunciation TEXT,
    prosody TEXT
) """

connection = sqlite3.connect("ratings.sqlite3")
connection.execute(query)
connection.commit()
connection.close()