import time
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError

from app.db import Base, engine
from app.routers import health, tasks


def _create_tables_with_retry(attempts: int = 10, delay_seconds: float = 2.0) -> None:
    # MySQL's official image briefly answers healthchecks from a temporary
    # init-only server before restarting into the real one, so the "healthy"
    # depends_on condition can still land us here a moment too early on a
    # fresh volume. Retry instead of crashing on that race.
    for attempt in range(1, attempts + 1):
        try:
            Base.metadata.create_all(bind=engine)
            return
        except OperationalError:
            if attempt == attempts:
                raise
            time.sleep(delay_seconds)


@asynccontextmanager
async def lifespan(app: FastAPI):
    _create_tables_with_retry()
    yield


app = FastAPI(title="Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(tasks.router)
