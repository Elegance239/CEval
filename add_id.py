import sqlite3

# sql1 = """
#     ALTER TABLE ratings ADD COLUMN clip_id TEXT
# """

# sql2 = """
#     CREATE UNIQUE INDEX IF NOT EXISTS ratings_trial_id_unique
#     ON ratings (trial_id)
# """

# sql3 = """
#     SELECT id, output_status, mos, pronunciation, prosody, trial_id
#     FROM ratings
#     ORDER BY id DESC
# """

# sql4 = """
#     ALTER TABLE ratings ADD COLUMN prosody_errors TEXT
# """

# sql5 = """
#     ALTER TABLE ratings ADD COLUMN pronunciation_errors TEXT
# """

sql6 = """
        CREATE TABLE IF NOT EXISTS assignments (
            participant_id TEXT NOT NULL,
            clip_id TEXT NOT NULL,
            assigned_at INTEGER NOT NULL DEFAULT (unixepoch()),
            PRIMARY KEY (participant_id, clip_id)
        )
"""
connection = sqlite3.connect("ratings.sqlite3")
connection.execute(sql6)
# connection.execute(sql3)
connection.commit()
connection.close()