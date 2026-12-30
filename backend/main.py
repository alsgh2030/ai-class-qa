from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from uuid import uuid4
from httpx import TimeoutException
from pypdf.errors import PdfReadError
from pydantic import BaseModel
from .rag_service import (
    load_document,
    split_documents,
    prepare_documents,
    create_vectorstore,
    ask_rag,
)

# React 개발 서버와 FastAPI가 서로 다른 포트에서 실행됩니다.
app = FastAPI(title="AI 수업 자료 Q&A")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

vectorstores = {}


class QuestionRequest(BaseModel):
    document_id: str
    question: str


@app.get("/")
def root():
    return {"message": "AI 수업 자료 Q&A"}


@app.post("/rag/documents")
def upload_documents(files: list[UploadFile] = File(...)):
    if not 1 <= len(files) <= 5:
        raise HTTPException(400, "파일은 1개 이상 5개 이하로 선택하세요.")

    max_size = 10 * 1024 * 1024
    docs = []

    for file in files:
        data = file.file.read(max_size + 1)
        if len(data) > max_size:
            raise HTTPException(413, "파일 용량은 10MB 이하여야 합니다.")

        filename = file.filename or ""
        try:
            docs.extend(load_document(data, filename))
        except (ValueError, PdfReadError) as error:
            raise HTTPException(400, f"{filename} 파일을 읽을 수 없습니다.") from error

    chunks = split_documents(docs)

    if not chunks:
        raise HTTPException(400, "검색할 문서 내용이 없습니다.")

    embedding_docs = prepare_documents(chunks)

    try:
        db = create_vectorstore(embedding_docs)
    except (ConnectionError, TimeoutException) as error:
        raise HTTPException(503, "Ollama 서버에 연결할 수 없습니다.") from error

    document_id = uuid4().hex
    vectorstores[document_id] = db

    return {
        "document_id": document_id,
        "files": len(files),
        "chunks": len(chunks),
    }


@app.post("/rag/ask")
def ask_question(request: QuestionRequest):
    question = request.question.strip()

    if not question:
        raise HTTPException(400, "질문을 입력하세요.")

    db = vectorstores.get(request.document_id)

    if db is None:
        raise HTTPException(404, "등록된 자료를 찾을 수 없습니다.")

    try:
        return ask_rag(question, db)
    except (ConnectionError, TimeoutException) as error:
        raise HTTPException(503, "Ollama 서버에 연결할 수 없습니다.") from error
