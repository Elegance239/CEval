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

sql4 = """
    ALTER TABLE ratings ADD COLUMN prosody_errors TEXT
"""

connection = sqlite3.connect("ratings.sqlite3")
connection.execute(sql4)
# connection.execute(sql3)
connection.commit()
connection.close()