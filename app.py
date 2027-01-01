from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import sqlite3

import json
from fastapi import HTTPException
from fastapi.responses import FileResponse

import random

app = FastAPI()
public = Path(__file__).resolve().parent / "public"

audio_root = Path("./Real")
catalog_path = Path(__file__).with_name("clips.json")
transcripts_path = Path(__file__).with_name("transcripts.json")
catalog = json.loads(catalog_path.read_text(encoding = "utf-8"))
transcript = json.loads(transcripts_path.read_text(encoding = "utf-8"))


clips_by_id = {}
for entry in catalog:
    clips_by_id[entry["id"]] = entry

class CompleteResponse(BaseModel):
    output_status: Literal["complete"]
    mos: int = Field(ge=1, le=5)
    pronunciation: Literal["yes", "no", "unsure"]
    prosody: Literal["yes", "no", "unsure"]
    trial_id: str
    clip_id: str
    prosody_errors: list[Literal["pausing", "intonation", "pace", "other_unsure"]]


class IncompleteResponse(BaseModel):
    output_status: Literal["incomplete"]
    trial_id: str
    clip_id: str


@app.post("/api/responses")
def receive_response(response: CompleteResponse | IncompleteResponse):
    data = response.model_dump()

    prosody_errors_text = None
    if data["output_status"] == "complete":
        prosody = data["prosody"]
        errors = data["prosody_errors"]
        prosody_errors_text = json.dumps(data["prosody_errors"])

        if prosody == "yes" and len(errors) == 0:
            raise HTTPException(status_code = 422, detail = "Select at least one prosody error.")

        if prosody != "yes" and len(errors) > 0:
            raise HTTPException(status_code = 422, detail = "Prosody error types require a Yes answer.")

    sql = """
        INSERT INTO ratings (trial_id, clip_id, output_status, mos, pronunciation, prosody, prosody_errors)
        VALUES (?,?,?,?,?,?,?)
        ON CONFLICT(trial_id) DO UPDATE SET
            clip_id = excluded.clip_id,
            output_status = excluded.output_status,
            mos = excluded.mos,
            pronunciation = excluded.pronunciation,
            prosody = excluded.prosody,
            prosody_errors = excluded.prosody_errors
    """
    values = (
        data["trial_id"],
        data["clip_id"],
        data["output_status"],
        data.get("mos"),
        data.get("pronunciation"),
        data.get("prosody"),
        prosody_errors_text
    )

    connection = sqlite3.connect(public.parent/"ratings.sqlite3")
    connection.execute(sql, values)
    connection.commit()
    connection.close()

    return response

@app.get("/api/clips/{clip_id}/audio")
def get_clip_audio(clip_id: str):
    lookup = clips_by_id.get(clip_id)
    if lookup is None:
        raise HTTPException(status_code = 404, detail = "Clip not Found!")
    new_path = audio_root / lookup["relativePath"]
    return FileResponse(new_path)

@app.get("/api/clips")
def get_clips():
    sql = """
        SELECT clip_id, COUNT(*)
        FROM ratings
        WHERE clip_id IS NOT NULL
        GROUP BY clip_id
    """
    connection = sqlite3.connect("ratings.sqlite3")
    result = connection.execute(sql)
    rows = result.fetchall()
    connection.close()

    grouped = dict(rows)

    def rating_count(entry):
        clip_id = entry["id"]
        return grouped.get(clip_id, 0)
    
    ranked = sorted(catalog, key = rating_count)

    clip_list = []
    seen_models = set()
    seen_groups = set()

    for entry in ranked:
        model = entry["model"]
        prefix = entry["sentenceId"].split("_", 1)[0]
        group_key = (entry["tier"], prefix)

        if model in seen_models or group_key in seen_groups:
            continue

        clip_list.append(entry)
        seen_models.add(model)
        seen_groups.add(group_key)

        if len(clip_list) == 3:
            break

    random.shuffle(clip_list)
    
    trunc = []
    for clip in clip_list:
        sentence = transcript[clip["tier"].lower()][clip["sentenceId"]]
        trunc.append({"id": clip["id"], "audioUrl": clip["audioUrl"], "transcript": sentence})
    return trunc

app.mount("/", StaticFiles(directory = public, html = True))