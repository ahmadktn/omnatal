from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import auth, device, sync, risk, chw, patient, voice
from app.middleware.rate_limit import limiter
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from loguru import logger

app = FastAPI(
    title="Omnatal Backend",
    version="2.0.0",
    docs_url="/docs" if settings.ENV == "development" else None,
    redoc_url=None
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "2.0.0"}

@app.on_event("startup")
async def startup_event():
    from app.database import async_session_factory
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile
    try:
        async with async_session_factory() as db:
            result = await db.execute(select(PatientProfile).limit(1))
            if not result.scalar_one_or_none():
                logger.info("Database is empty, auto-seeding...")
                from seed_data import seed_data
                await seed_data()
    except Exception as e:
        logger.error(f"Auto-seeding during startup failed: {str(e)}")

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(device.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(patient.router, prefix="/api/v1/patient", tags=["Patient"])
app.include_router(sync.router, prefix="/api/v1/sync", tags=["Sync"])
app.include_router(risk.router, prefix="/api/v1/risk", tags=["Risk"])
app.include_router(chw.router, prefix="/api/v1/chw", tags=["CHW"])
app.include_router(voice.router, prefix="/api/v1/voice", tags=["Voice"])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.PORT)
