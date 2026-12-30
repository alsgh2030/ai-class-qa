# AI Class Q&A

**PDF·TXT 수업 자료로 질문하고, 검색된 근거와 함께 답변을 확인하는 로컬 RAG 웹서비스**

2026.12 · 개인 프로젝트 · MVP 완료

## 프로젝트 소개

수업에서 배운 Python, PyTorch, LangChain, FastAPI와 React를 연결한 개인 프로젝트입니다.
문서 내용을 처음부터 모델에 학습시키는 대신, 질문과 관련된 문서 조각을 벡터 검색한 뒤 사전학습 언어 모델에 전달합니다.
문서 로딩부터 임베딩, 검색, 답변 생성, API 연동까지 단계별로 구현했습니다.

## 주요 기능

| 기능 | 구현 내용 |
| --- | --- |
| 문서 등록 | TXT(UTF-8)와 텍스트 기반 PDF 업로드, 1~5개 파일, 파일당 10MiB 제한 |
| 텍스트 분할 | 최대 500자, 80자 중첩을 적용하고 파일명·PDF 페이지 번호 유지 |
| 임베딩 및 검색 | Ollama의 nomic-embed-text로 768차원 벡터를 생성하고 Chroma에서 유사 문서 검색 |
| 답변 생성 | Qwen2.5-1.5B-Instruct의 로컬 추론, 검색된 문서를 프롬프트에 포함 |
| 출처 표시 | 검색 파일명, PDF 페이지 번호, 검색 거리 표시 |
| 웹 인터페이스 | React 기반 반응형 화면, 파일 선택·등록 상태·답변·오류 안내 |

## 서비스 구조

```mermaid
flowchart LR
    UI["React 웹 화면"] -->|"PDF / TXT 업로드"| API["FastAPI"]
    API --> LOAD["문서 로드 · 텍스트 분할"]
    LOAD --> EMB["Ollama 임베딩"]
    EMB --> DB[("Chroma 벡터 DB")]
    UI -->|"문서 ID + 질문"| API
    API --> QEMB["질문 임베딩"]
    QEMB --> DB
    DB --> RET["관련 청크 2개 검색"]
    RET --> QWEN["Qwen 답변 생성"]
    QWEN -->|"답변 + 검색 출처"| API
    API --> UI
```

### RAG 처리 과정

1. PDF는 PyPDF, TXT는 UTF-8로 읽어 LangChain Document로 저장합니다.
2. RecursiveCharacterTextSplitter로 문서 본문을 나누고 원본 출처를 보존합니다.
3. 문서에는 `search_document:`, 질문에는 `search_query:` 접두사를 붙여 Nomic 모델에 전달합니다.
4. 문서별 Chroma 컬렉션을 생성하고, 질문과 가까운 청크를 기본 2개 검색합니다.
5. 검색 결과를 Qwen의 입력 문맥으로 구성합니다. 자료에 답이 없으면 근거가 부족하다고 답하도록 프롬프트를 설계했습니다.
6. 새로 생성된 토큰만 디코딩하여 답변 및 검색 출처를 반환합니다.

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| Frontend | React, Vite, Axios, Tailwind CSS, Lucide React, SweetAlert2 |
| Backend | Python 3.10, FastAPI, Uvicorn, Pydantic, PyPDF |
| AI / RAG | PyTorch, Hugging Face Transformers, LangChain, Ollama, Chroma |
| 모델 | Qwen/Qwen2.5-1.5B-Instruct · nomic-embed-text |

## 프로젝트 구조

```text
ai-class-qa/
├── backend/
│   ├── main.py                 # FastAPI 엔드포인트
│   ├── rag_service.py          # 문서 로딩 · 검색 · 답변 생성
│   └── requirements-rag.txt    # 파이썬 패키지
├── frontend/front/
│   ├── src/App.jsx              # 업로드 · 질문 · 답변 UI
│   ├── src/index.css            # 스타일
│   └── package.json
├── rag_qa.ipynb                 # RAG 실습 노트북
├── jazz.txt                     # 재즈 기초 샘플 문서
└── README.md
```

## 실행 방법

Windows PowerShell 기준입니다. Python 3.10, Node.js 및 Ollama가 필요합니다 (검증 환경: Python 3.10.22, Node.js 24.21.0). 처음 Qwen을 로드할 때 모델 파일을 받기 위한 인터넷 연결과 충분한 디스크 공간이 필요합니다.

### 1. 프로젝트 준비

```powershell
git clone https://github.com/alsgh2030/ai-class-qa.git
cd ai-class-qa
conda create -n rag_qa python=3.10 -y
conda activate rag_qa
```

기존에 `rag_qa` 환경이 있다면 환경 생성은 생략합니다.

PyTorch는 사용하는 장치에 맞게 설치합니다. 개발 환경에서 검증한 버전은 PyTorch 2.5.1 + CUDA 12.1(학원 PC)입니다.

```powershell
# NVIDIA CUDA 12.1 환경 예시
python -m pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cu121
python -m pip install -r backend/requirements-rag.txt
```

CUDA가 없는 환경에서는 [PyTorch 설치 안내](https://pytorch.org/get-started/locally/)에 따라 CPU용 빌드를 사용합니다. 코드는 CUDA 사용 가능 여부에 따라 GPU(FP16) 또는 CPU(FP32)를 선택합니다.

### 2. Ollama 준비

[Ollama 공식 사이트](https://ollama.com/download)에서 본체를 설치한 후 터미널에서 실행합니다.

```powershell
ollama pull nomic-embed-text
ollama list
```

Ollama 서버가 실행되어 있지 않다면 별도의 터미널에서 `ollama serve`를 실행합니다. 이미 실행 중이라면 추가로 시작할 필요가 없습니다.

### 3. FastAPI 실행

프로젝트 루트에서 실행합니다.

```powershell
conda activate rag_qa
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

- API 문서: http://127.0.0.1:8001/docs

Conda 외부의 사용자 사이트 패키지가 섞여 import 오류가 발생하는 경우, 현재 PowerShell에 `$env:PYTHONNOUSERSITE="1"`을 설정한 뒤 실행할 수 있습니다.

### 4. React 실행

새 터미널에서 프로젝트 루트 기준으로 실행합니다.

```powershell
cd frontend/front
npm ci
npm run dev
```

- 웹 화면: http://localhost:5173
- 종료: 실행 중인 터미널에서 Ctrl+C

## API

| Method | Endpoint | 설명 |
| --- | --- | --- |
| GET | `/` | 서버 연결 확인 |
| POST | `/rag/documents` | multipart/form-data의 `files`를 업로드하고 `document_id`, `files`, `chunks` 반환 |
| POST | `/rag/ask` | `document_id`, `question`을 받아 `answer`, `sources` 반환 |

문서 등록 성공 응답 예시:

```json
{
  "document_id": "등록 시 발급되는 고유 ID",
  "files": 1,
  "chunks": 6
}
```

질문 요청 예시:

```json
{
  "document_id": "등록 시 발급되는 고유 ID",
  "question": "피아노 트리오의 악기 편성은 무엇인가요?"
}
```

## 실제 실행 결과

샘플 `jazz.txt`를 등록해 질문한 결과입니다.

> **질문:** 피아노 트리오의 악기 편성은 무엇인가요?
>
> **응답:** 피아노 트리오는 대표적인 재즈 편성입니다. 이 편성에는 피아노, 베이스, 그리고 드럼이 포함됩니다.

검색된 참고 자료 예시:

| 파일명 | 페이지 | 검색 거리 |
| --- | --- | ---: |
| jazz.txt | 해당 없음 | 0.500 |
| jazz.txt | 해당 없음 | 0.501 |

### 검증 항목

- TXT 단독 및 TXT·텍스트 PDF 함께 등록, PDF 페이지 정보 보존
- 파일 수 및 용량 제한, 지원하지 않는 형식, 빈 문서, 손상된 PDF 예외 처리
- 빈 질문·미등록 문서 ID·필수 필드 누락·Ollama 연결 오류 응답 확인
- 실제 Ollama 임베딩, Chroma 검색 및 Qwen GPU 추론
- 브라우저에서 파일 등록 → 질문 → 답변·출처 표시
- React ESLint, 프로덕션 빌드, 데스크톱 및 모바일 레이아웃 확인

## 한계 및 개선 방향

- 현재 PDF는 텍스트 추출만 지원하며 이미지로 된 스캔 PDF에는 OCR이 필요합니다.
- 벡터 저장소와 문서 ID는 서버 프로세스의 메모리에 유지됩니다. 서버를 재시작하면 문서를 다시 등록해야 합니다.
- 검색 거리는 작을수록 검색상 가까운 후보를 뜻하며, 답변의 신뢰도나 정답 확률 또는 실제 인용을 보장하지 않습니다.
- 사전학습 모델과 문서 기반 프롬프트를 사용하지만, 근거 없는 답변 발생을 완전히 방지할 수는 없습니다. 한국어 검색·생성 평가 및 근거 부족 처리 개선이 후속 과제입니다.
- 로컬 개발용 MVP로, 인증·영구 저장·다중 사용자 운영·공개 배포는 범위에 포함하지 않았습니다.

모델 가중치와 개인 수업 자료는 저장소에 포함하지 않습니다.
