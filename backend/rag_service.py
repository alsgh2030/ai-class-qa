import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
from langchain_core.documents import Document
from io import BytesIO
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaEmbeddings
from langchain_chroma import Chroma
from uuid import uuid4

# GPU 사용 가능 여부 확인
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

model_id = 'Qwen/Qwen2.5-1.5B-Instruct'

# 모델과 토크나이저는 최초 요청 시 불러옴
tokenizer = None
model = None


def load_model():
    global tokenizer, model

    if model is None:
        # GPU = float16, CPU = float32
        dtype = torch.float16 if device.type == 'cuda' else torch.float32

        loaded_tokenizer = AutoTokenizer.from_pretrained(model_id)
        loaded_model = AutoModelForCausalLM.from_pretrained(
            model_id,
            dtype=dtype
        ).to(device)

        # 추론 모드 설정
        loaded_model.eval()

        tokenizer = loaded_tokenizer
        model = loaded_model

    return tokenizer, model

def load_txt(file_content, filename):
    # bytes = 업로드된 파일의 원본 데이터
    # decode = bytes를 문자열로 변환
    text = file_content.decode('utf-8-sig')

    # 공백뿐인 문서는 제외
    if not text.strip():
        raise ValueError('문서에 텍스트가 없습니다.')

    # Document = 본문과 출처 정보를 함께 저장
    docs = [Document(
        page_content=text,
        metadata={'source': filename}
    )]

    return docs

def load_pdf(file_content, filename):
    # BytesIO = 파일의 bytes를 읽을 수 있는 파일 객체로 변환
    reader = PdfReader(BytesIO(file_content))
    docs = []

    # PDF 페이지 페이지 번호는 1부터 시작
    for page_number, page in enumerate(reader.pages, start=1):
        # extract_text = 페이지에서 텍스트 추출
        text = page.extract_text() or ''

        # 텍스트가 없는 페이지는 제외
        if text.strip():
            docs.append(Document(
                page_content=text,
                metadata={
                    'source': filename,
                    'page': page_number
                }
            ))

    # 이미지로만 구성된 PDF 등은 OCR이 필요함
    if not docs:
        raise ValueError('PDF에서 읽을 수 있는 텍스트가 없습니다.')

    return docs

def split_documents(docs):
    # chunk_size = 청크당 최대 500자
    # chunk_overlap = 청크 사이 최대 80자 중복
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=80
    )

    # Document의 본문을 분할하고 출처 정보 유지
    chunks = splitter.split_documents(docs)

    return chunks

def prepare_documents(chunks):
    embedding_docs = []

    # search_documents = 검색 대상 문서임을 표시
    for chunk in chunks:
        embedding_docs.append(Document(
            page_content='search_document: ' + chunk.page_content,
            metadata=chunk.metadata.copy()
        ))

    return embedding_docs

def load_embeddings():
    # 임베딩 = 텍스트를 의미가 담긴 숫자 벡터로 변환
    embeddings = OllamaEmbeddings(
        model='nomic-embed-text'
    )

    return embeddings

def create_vectorstore(embedding_docs):
    if not embedding_docs:
        raise ValueError('저장할 문서가 없습니다.')

    embeddings = load_embeddings()

    # UUID = 업로드별로 고유한 컬렉션 이름 생성
    collection_name = 'rag_' + uuid4().hex

    # 문서 임베딩 및 벡터 DB 저장
    db = Chroma.from_documents(
        documents=embedding_docs,
        embedding=embeddings,
        collection_name=collection_name
    )

    return db

def search_context(question, db, k=2):
    # 검색에 사용할 질문이라는 표시
    search_question = 'search_query: ' + question

    # 질문과 유사한 문서 검색
    results = db.similarity_search_with_score(
        search_question,
        k=k
    )

    context = ''

    for i, (doc, score) in enumerate(results, start=1):
        content = doc.page_content.replace('search_document: ', '', 1)
        context += f'[{i}] {content}\n\n'

    return context, results

def make_messages(question, context):
    prompt = f'''
아래 참고 자료에 있는 내용만 사용하여 답하세요.
자료에 답이 없으면 근거가 부족하다고 답하세요.
한국어로 2~3문장으로 답하세요.

참고 자료:
{context}

질문: {question}
'''

    return [{'role': 'user', 'content': prompt}]

def tokenize_messages(messages, tokenizer):
    # Qwen 대화 형식의 문자열로 변환
    text = tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True
    )

    # 문자열을 토큰 번호와 텐서로 변환
    inputs = tokenizer(
        text,
        return_tensors='pt',
        add_special_tokens=False
    )

    # 모델과 같은 장치로 이동
    inputs = inputs.to(device)

    return inputs

def generate_tokens(inputs, model):
    # 추론 중 기울기 계산 생략
    with torch.no_grad():
        outputs = model.generate(
            input_ids=inputs['input_ids'],
            attention_mask=inputs['attention_mask'],
            max_new_tokens=200,
            do_sample=False
        )

    return outputs

def decode_answer(inputs, outputs, tokenizer):
    # 입력 토큰의 길이
    input_length = inputs['input_ids'].shape[1]

    # 새로 생성된 답변 토큰만 추출
    answer_tokens = outputs[0][input_length:]

    # 토큰 번호를 문자열로 변환
    return tokenizer.decode(
        answer_tokens,
        skip_special_tokens=True
    )

def ask_rag(question, db, k=2):
    # 관련 문서 검색
    context, results = search_context(question, db, k=k)

    if not results:
        return {
            'answer': '자료에 근거가 부족합니다.',
            'sources': []
        }

    # Qwen 답변 생성
    tokenizer, model = load_model()
    messages = make_messages(question, context)
    inputs = tokenize_messages(messages, tokenizer)
    outputs = generate_tokens(inputs, model)
    answer = decode_answer(inputs, outputs, tokenizer)

    # 검색된 문서의 출처 정보 저장
    sources = []
    for doc, distance in results:
        sources.append({
            'source': doc.metadata.get('source'),
            'page': doc.metadata.get('page'),
            'distance': float(distance)
        })

    return {
        'answer': answer,
        'sources': sources
    }

def load_document(file_content, filename):
    # 파일 확장자 확인
    filename_lower = filename.lower()

    if filename_lower.endswith('.txt'):
        return load_txt(file_content, filename)
    elif filename_lower.endswith('.pdf'):
        return load_pdf(file_content, filename)
    else:
        raise ValueError('TXT 또는 PDF 파일만 지원합니다.')