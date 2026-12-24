import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
from langchain_core.documents import Document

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