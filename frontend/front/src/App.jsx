import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  CircleDot,
  FileText,
  Info,
  LoaderCircle,
  MessageCircle,
  Upload,
} from "lucide-react";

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


  // 알림과 파일명 표시는 화면에서만 관리합니다.
  const [selectedFiles, setSelectedFiles] = useState([]);

  useEffect(() => {
    if (!documentId) return;
    void Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: "자료 등록 완료",
      showConfirmButton: false,
      timer: 2800,
      timerProgressBar: true,
    });
  }, [documentId]);


  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <header className="border-b border-black/[0.07] bg-white">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1d1d1f] text-white">
              <BookOpen size={19} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Study Q&A</span>
          </div>
          <span className="flex items-center gap-2 text-xs font-medium text-[#6e6e73] sm:text-sm">
            <CircleDot size={14} strokeWidth={1.8} aria-hidden="true" />
            로컬 RAG
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-5 pb-12 pt-12 sm:px-8 sm:pt-16">
        <div className="mb-9">
          <p className="mb-3 text-xs font-semibold tracking-[0.13em] text-[#6e6e73]">
            개인 학습 공간
          </p>
          <h1 className="text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[1.12] tracking-[-0.045em]">
            수업 자료 Q&amp;A
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-[#6e6e73] sm:text-base">
            PDF 또는 TXT 자료를 등록하고 궁금한 내용을 질문하세요.
            등록한 문서를 바탕으로 답변과 참고 자료를 확인할 수 있습니다.
          </p>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <section className="surface p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight">자료 등록</h2>
                <span className="step-number">01</span>
              </div>
              <form onSubmit={uploadDocuments} className="space-y-4">
                <label
                  htmlFor="files"
                  className="relative flex min-h-[154px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#c5c5ca] bg-[#fafafa] p-5 text-center transition-colors hover:border-[#86868b] hover:bg-white focus-within:ring-2 focus-within:ring-[#0071e3] has-disabled:cursor-not-allowed has-disabled:opacity-60"
                >
                  <input
                    id="files"
                    type="file"
                    name="files"
                    accept=".pdf,.txt"
                    multiple
                    required
                    disabled={!!busy}
                    onChange={(event) => setSelectedFiles(Array.from(event.target.files))}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                  />
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#525257] shadow-sm">
                    <Upload size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold">파일 선택</span>
                  <span className="text-xs leading-relaxed text-[#6e6e73]">
                    PDF, TXT · 최대 5개<br />파일당 10MB 이하
                  </span>
                </label>
                {selectedFiles.length > 0 && (
                  <ul aria-label="선택된 파일" className="space-y-1">
                    {selectedFiles.map((file, index) => (
                      <li key={index} className="flex items-center gap-2 rounded-lg bg-[#f5f5f7] px-3 py-2.5">
                        <FileText size={15} className="shrink-0 text-[#6e6e73]" aria-hidden="true" />
                        <span title={file.name} className="min-w-0 truncate text-xs font-medium">{file.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="submit" disabled={!!busy} className="button button-dark w-full">
                  {busy === "upload" ? (
                    <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowUp size={17} aria-hidden="true" />
                  )}
                  {busy === "upload" ? "자료 등록 중..." : "자료 업로드"}
                </button>
              </form>

              <div className="mt-5 border-t border-black/[0.06] pt-4" role="status" aria-live="polite">
                {documentId ? (
                  <div className="flex items-center gap-2 text-sm font-medium text-[#217a4a]">
                    <CheckCircle2 size={17} aria-hidden="true" />
                    자료 등록 완료
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-[#6e6e73]">
                    <CircleDot size={15} aria-hidden="true" />
                    등록된 자료가 없습니다.
                  </div>
                )}
              </div>
            </section>

            <div className="px-1 text-xs leading-6 text-[#6e6e73]">
              <div className="mb-1 flex items-center gap-2 font-medium text-[#515154]">
                <Info size={15} aria-hidden="true" />
                이용 안내
              </div>
              텍스트가 포함된 PDF와 TXT를 지원합니다. 서버를 재시작하면 자료를 다시 등록해야 합니다.
            </div>
          </aside>

          <div className="min-w-0 space-y-5">
            <section className="surface p-6 sm:p-8">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight">질문하기</h2>
                <span className="step-number">02</span>
              </div>
              <form onSubmit={askQuestion} className="space-y-4">
                <label htmlFor="question" className="sr-only">질문</label>
                <textarea
                  id="question"
                  disabled={!!busy}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="등록한 자료에서 어떤 내용이 궁금하신가요?"
                  rows={3}
                  className="block w-full resize-y rounded-xl border border-[#d2d2d7] bg-white px-4 py-3.5 text-[15px] leading-6 outline-none transition focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 disabled:bg-[#f5f5f7] disabled:opacity-65"
                />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-[#6e6e73]">
                    {documentId ? "등록된 자료를 기반으로 답변합니다." : "먼저 자료를 등록해 주세요."}
                  </p>
                  <button
                    type="submit"
                    disabled={!documentId || !question.trim() || !!busy}
                    className="button button-primary sm:w-auto"
                  >
                    {busy === "ask" ? (
                      <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowRight size={17} aria-hidden="true" />
                    )}
                    {busy === "ask" ? "답변 생성 중..." : "질문하기"}
                  </button>
                </div>
              </form>
            </section>

            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#f2cccc] bg-[#fff6f6] px-4 py-3.5 text-sm leading-6 text-[#9c2525]">
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <section className="surface min-h-[285px] p-6 sm:p-8" aria-labelledby="answer-heading">
              <div className="mb-6 flex items-center justify-between">
                <h2 id="answer-heading" className="text-base font-semibold tracking-tight">AI 답변</h2>
                <span className="step-number">03</span>
              </div>
              {busy === "ask" ? (
                <div role="status" className="flex min-h-[168px] flex-col items-center justify-center gap-3 text-center">
                  <LoaderCircle size={23} className="animate-spin text-[#0071e3]" aria-hidden="true" />
                  <p className="text-sm font-medium">문서를 검색하고 답변을 생성하고 있습니다.</p>
                  <p className="text-xs text-[#6e6e73]">첫 번째 답변은 시간이 걸릴 수 있습니다.</p>
                </div>
              ) : result ? (
                <div aria-live="polite">
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.9] text-[#1d1d1f]">{result.answer}</p>
                  <div className="mt-7 border-t border-black/[0.07] pt-5">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <BookOpen size={16} strokeWidth={1.8} aria-hidden="true" />
                      검색된 참고 자료
                    </h3>
                    {result.sources.length === 0 && <p className="text-sm text-[#6e6e73]">검색된 참고 자료가 없습니다.</p>}
                    <ul className="space-y-2">
                      {result.sources.map((source, index) => (
                        <li key={index} className="flex flex-col gap-2 rounded-xl bg-[#f5f5f7] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                            <FileText size={16} className="shrink-0 text-[#6e6e73]" aria-hidden="true" />
                            <span className="min-w-0 break-words">
                              {source.source}
                              {source.page != null && ` (${source.page}페이지)`}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-[#6e6e73]">거리: {source.distance.toFixed(3)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs leading-5 text-[#6e6e73]">검색 거리는 답변의 신뢰도가 아닙니다.</p>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[168px] flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#86868b]">
                    <MessageCircle size={23} strokeWidth={1.6} aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium">아직 답변이 없습니다.</p>
                  <p className="text-xs leading-5 text-[#6e6e73]">자료를 등록하고 질문하면 여기에 답변이 표시됩니다.</p>
                </div>
              )}
            </section>
          </div>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.07] pt-5 text-xs text-[#86868b]">
          <span>Study Q&A · 개인 RAG 프로젝트</span>
          <span>Qwen · Ollama · Chroma</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
