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


class IncompleteResponse(BaseModel):
    output_status: Literal["incomplete"]


@app.post("/api/responses")
def receive_response(response: CompleteResponse | IncompleteResponse):
    response.model_dump()
    return response


app.mount("/", StaticFiles(directory=public, html=True))