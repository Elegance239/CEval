from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import sqlite3

app = FastAPI()
public = Path(__file__).resolve().parent / "public"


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
        INSERT INTO ratings (trial_id, output_status, mos, pronunciation, prosody)
        VALUES (?,?,?,?,?)
        ON CONFLICT(trial_id) DO UPDATE SET
            output_status = excluded.output_status,
            mos = excluded.mos,
            pronunciation = excluded.pronunciation,
            prosody = excluded.prosody
    """
    values = (
        data["trial_id"],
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


app.mount("/", StaticFiles(directory=public, html=True))