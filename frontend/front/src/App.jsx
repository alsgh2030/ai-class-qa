import { useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8001";

function errorMessage(err) {
  const detail = err.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (err.response) return "요청 내용을 확인해 주세요.";
  return "서버에 연결할 수 없습니다.";
}

function App() {
  const [documentId, setDocumentId] = useState("");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function uploadDocuments(event) {
    event.preventDefault();
    if (busy) return;
    const formData = new FormData(event.currentTarget);
    setBusy("upload");
    setError("");

    try {
      const { data } = await axios.post(`${API_URL}/rag/documents`, formData);
      setDocumentId(data.document_id);
      setResult(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  }

  async function askQuestion(event) {
    event.preventDefault();
    const text = question.trim();
    if (!documentId || !text || busy) return;
    setBusy("ask");
    setError("");
    setResult(null);

    try {
      const { data } = await axios.post(`${API_URL}/rag/ask`, {
        document_id: documentId,
        question: text,
      });
      setResult(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setDocumentId("");
        setError("등록된 자료를 찾을 수 없습니다. 다시 업로드해 주세요.");
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy("");
    }
  }

  return (
    <main>
      <h1>AI 수업 자료 Q&amp;A</h1>
      <p>수업 자료를 기반으로 질문에 답하는 RAG 프로젝트입니다.</p>
      <form onSubmit={uploadDocuments}>
        <label htmlFor="files">수업 자료 선택</label>
        <input
          id="files"
          type="file"
          name="files"
          accept=".pdf,.txt"
          multiple
          required
          disabled={!!busy}
        />
        <button type="submit" disabled={!!busy}>
          자료 업로드
        </button>
      </form>
      <form onSubmit={askQuestion}>
        <label htmlFor="question">질문</label>
        <input
          id="question"
          disabled={!!busy}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="질문을 입력하세요"
        />
        <button
          type="submit"
          disabled={!documentId || !question.trim() || !!busy}
        >
          질문하기
        </button>
      </form>
      {documentId && <p>자료 등록 완료. 질문할 수 있습니다.</p>}
      {busy === "upload" && <p>자료 등록 중...</p>}
      {busy === "ask" && <p>답변 생성 중...</p>}
      {error && <p role="alert">{error}</p>}
      {result && (
        <section>
          <h2>AI 답변</h2>
          <p>{result.answer}</p>
          <h3>검색된 참고 자료</h3>
          {result.sources.length === 0 && <p>검색된 참고 자료가 없습니다.</p>}
          <ul>
            {result.sources.map((source, index) => (
              <li key={index}>
                {source.source}
                {source.page != null && ` (${source.page}페이지)`}
                {" / 거리: "}
                {source.distance.toFixed(3)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default App;
