from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import sqlite3

import json
from fastapi import HTTPException
from fastapi.responses import FileResponse

app = FastAPI()
public = Path(__file__).resolve().parent / "public"

audio_root = Path("./Real")
catalog_path = Path(__file__).with_name("clips.json")
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))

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


class IncompleteResponse(BaseModel):
    output_status: Literal["incomplete"]
    trial_id: str
    clip_id: str


@app.post("/api/responses")
def receive_response(response: CompleteResponse | IncompleteResponse):
    data = response.model_dump()
    sql = """
        INSERT INTO ratings (trial_id, clip_id, output_status, mos, pronunciation, prosody)
        VALUES (?,?, ?,?,?,?)
        ON CONFLICT(trial_id) DO UPDATE SET
            clip_id = excluded.clip_id,
            output_status = excluded.output_status,
            mos = excluded.mos,
            pronunciation = excluded.pronunciation,
            prosody = excluded.prosody
    """
    values = (
        data["trial_id"],
        data["clip_id"],
        data["output_status"],
        data.get("mos"),
        data.get("pronunciation"),
        data.get("prosody")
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

app.mount("/", StaticFiles(directory=public, html=True))