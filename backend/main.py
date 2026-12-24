from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# React 개발 서버와 FastAPI가 서로 다른 포트에서 실행됩니다.
app = FastAPI(title="AI 수업 자료 Q&A")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "AI 수업 자료 Q&A"}
