import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const ACCENTS = [
  { code: 'en-US', label: '미국 발음 (US)', flag: '🇺🇸' },
  { code: 'en-GB', label: '영국 발음 (UK)', flag: '🇬🇧' },
  { code: 'en-AU', label: '호주 발음 (AU)', flag: '🇦🇺' },
];

export default function TtsSttLab() {
  const [text, setText] = useState(
    'Welcome to the English Education Research & Teaching Archive. Upload an English PDF file or paste any English passage here to listen with US, UK, or Australian pronunciation.'
  );
  const [fileName, setFileName] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  // TTS 상태
  const [accent, setAccent] = useState('en-US');
  const [rate, setRate] = useState(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // STT 상태
  const [isListening, setIsListening] = useState(false);
  const [sttText, setSttText] = useState('');
  const [sttError, setSttError] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  // PDF 파일에서 영어 텍스트 추출
  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPdfError('');
    setPdfLoading(true);
    setFileName(file.name);
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setIsPaused(false);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let extracted = '';

      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(' ');
        extracted += pageText + '\n\n';
      }

      const cleaned = extracted.trim();
      if (!cleaned) {
        setPdfError('PDF에서 텍스트를 찾을 수 없습니다. (스캔된 이미지 PDF일 수 있습니다.)');
      } else {
        setText(cleaned);
      }
    } catch (err) {
      console.error('PDF 추출 오류:', err);
      setPdfError('PDF 파일을 읽는 중 오류가 발생했습니다. 다른 PDF 파일로 시도해 주세요.');
    } finally {
      setPdfLoading(false);
    }
  };

  // TTS 읽기 시작
  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      alert('현재 브라우저는 음성 읽기(TTS)를 지원하지 않습니다.');
      return;
    }
    if (!text.trim()) return;

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang === accent) ||
      voices.find((v) => v.lang.startsWith(accent.split('-')[0]));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    setIsSpeaking(true);
    setIsPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (window.speechSynthesis?.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  // STT 음성 인식 시작/중지
  const handleToggleStt = () => {
    setSttError('');
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSttError(
        '현재 브라우저는 음성 인식(STT)을 지원하지 않습니다. Chrome 또는 Edge 브라우저를 이용해 주세요.'
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = accent;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setSttText(transcript.trim());
    };

    recognition.onerror = (event) => {
      console.error('STT 오류:', event.error);
      setSttError('마이크 권한이 차단되었거나 음성 인식 중 오류가 발생했습니다.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  return (
    <section className="space-y-6">
      {/* 발음 선택 및 PDF 업로드 상단 카드 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-blue-600" />
              영어 원문 PDF 읽기 (TTS) &amp; 말하기 연습 (STT)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              영어 원문 PDF를 업로드하면 텍스트를 추출해 미국·영국·호주 발음으로 읽어줍니다.
            </p>
          </div>

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition shadow-sm">
            <Upload className="w-4 h-4" />
            {pdfLoading ? 'PDF 읽는 중...' : '영어 원문 PDF 올리기'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfUpload}
              className="hidden"
            />
          </label>
        </div>

        {fileName && (
          <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            <FileText className="w-3.5 h-3.5" />
            불러온 파일: {fileName}
          </div>
        )}

        {pdfError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {pdfError}
          </div>
        )}

        {/* 발음(억양) 선택 & 속도 조절 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 mr-1">
              발음 선택:
            </span>
            {ACCENTS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setAccent(item.code)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  accent === item.code
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.flag} {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700">속도:</span>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-24 accent-blue-600"
            />
            <span className="font-semibold text-slate-700 w-8">
              {rate.toFixed(1)}x
            </span>
          </div>
        </div>

        {/* 영어 원문 텍스트 영역 */}
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="PDF를 올리거나 여기에 영어 원문을 직접 입력·수정하세요..."
          className="w-full p-4 text-sm text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 leading-relaxed resize-y mb-4"
        />

        {/* TTS 재생 컨트롤 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-sm"
          >
            <Play className="w-4 h-4" />
            {isPaused ? '이어서 읽기' : isSpeaking ? '다시 읽기' : '원문 읽어주기'}
          </button>

          {isSpeaking && !isPaused && (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition"
            >
              <Pause className="w-4 h-4" />
              일시정지
            </button>
          )}

          {(isSpeaking || isPaused) && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-semibold transition"
            >
              <Square className="w-4 h-4" />
              정지
            </button>
          )}
        </div>
      </div>

      {/* STT 말하기 연습 카드 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Mic className="w-4 h-4 text-blue-600" />
              영어 말하기 받아쓰기 (STT 연습)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              위에서 선택한 발음({accent}) 기준으로 영어를 말하면 실시간으로 문장을 받아적어 줍니다.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleStt}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition shadow-sm ${
              isListening
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                녹음 중지
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                말하기 시작
              </>
            )}
          </button>
        </div>

        {sttError && (
          <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {sttError}
          </div>
        )}

        <div className="p-4 min-h-[100px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 leading-relaxed whitespace-pre-line">
          {sttText || '여기에 말한 영어 문장이 실시간으로 표시됩니다...'}
        </div>
      </div>
    </section>
  );
}
