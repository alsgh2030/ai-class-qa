# AI 수업 자료 Q&A

수업에서 사용한 React / FastAPI 구조를 활용해 PDF 또는 TXT 자료를 검색하고 근거 기반 답변을 생성하는 RAG 개인 프로젝트입니다.

이 첫 커밋은 개발 중인 사본에서 초기 환경을 재구성한 스냅샷입니다. RAG 모델 연결, UI 및 Colab 노트북은 기능별 후속 커밋으로 추가합니다.

## 백엔드
```powershell
conda activate rag_qa
python -m pip install -r backend/requirements-rag.txt
python -m uvicorn backend.rag_main:app --host 127.0.0.1 --port 8001
```

## 프론트엔드
```powershell
cd frontend/front
npm ci
npm run dev
```

- FastAPI: http://127.0.0.1:8001/docs
- React: http://localhost:5173

초기 단계에서는 기본 화면 및 서버 연결만 준비합니다. 모델 가중치와 개인 자료는 Git에 올리지 않습니다.
