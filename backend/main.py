from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, accounts, emails, drafts, ai, profile
import uvicorn

app = FastAPI(
    title="MailMind API",
    description="AI-powered email assistant — production backend",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,     prefix="/auth",     tags=["Auth"])
app.include_router(accounts.router, prefix="/accounts", tags=["Accounts"])
app.include_router(emails.router,   prefix="/emails",   tags=["Emails"])
app.include_router(drafts.router,   prefix="/drafts",   tags=["Drafts"])
app.include_router(ai.router,       prefix="/ai",       tags=["AI"])
app.include_router(profile.router,  prefix="/profile",  tags=["Profile"])

@app.get("/health")
def health(): return {"status": "ok", "version": "1.0.0"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
