import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { INITIAL_IDEAS, SAMPLE_RESEARCH } from './data/sampleResearch';

const STORAGE_KEY = 'english_edu_ideas_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState('research'); // 'research' | 'ideas'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('전체');
  const [selectedPaper, setSelectedPaper] = useState(null);

  // 콘텐츠 아이디어 상태 (localStorage 연동)
  const [ideas, setIdeas] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_IDEAS;
    } catch {
      return INITIAL_IDEAS;
    }
  });

  const [ideaForm, setIdeaForm] = useState({
    title: '',
    category: '수업 설계',
    content: '',
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
    } catch {
      // localStorage 저장 실패 시 무시
    }
  }, [ideas]);

  // 연구 자료 태그 목록 추출
  const allTags = useMemo(() => {
    const tagSet = new Set();
    SAMPLE_RESEARCH.forEach((item) => item.tags.forEach((t) => tagSet.add(t)));
    return ['전체', ...Array.from(tagSet)];
  }, []);

  // 연구 자료 필터링
  const filteredResearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_RESEARCH.filter((item) => {
      const matchesTag =
        selectedTag === '전체' || item.tags.includes(selectedTag);
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.authors.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [searchQuery, selectedTag]);

  // 콘텐츠 아이디어 필터링
  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [ideas, searchQuery]);

  const handleSaveIdea = (e) => {
    e.preventDefault();
    if (!ideaForm.title.trim() || !ideaForm.content.trim()) return;

    const today = new Date().toISOString().slice(0, 10);

    if (editingId) {
      setIdeas((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? { ...item, ...ideaForm, updatedAt: today }
            : item
        )
      );
      setEditingId(null);
    } else {
      const newIdea = {
        id: `idea-${Date.now()}`,
        title: ideaForm.title.trim(),
        category: ideaForm.category,
        content: ideaForm.content.trim(),
        updatedAt: today,
      };
      setIdeas((prev) => [newIdea, ...prev]);
    }

    setIdeaForm({ title: '', category: '수업 설계', content: '' });
  };

  const handleEditIdea = (idea) => {
    setEditingId(idea.id);
    setIdeaForm({
      title: idea.title,
      category: idea.category,
      content: idea.content,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteIdea = (id) => {
    setIdeas((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setIdeaForm({ title: '', category: '수업 설계', content: '' });
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setIdeaForm({ title: '', category: '수업 설계', content: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* 사이트 제목 */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  영어교육 연구 아카이브
                </h1>
                <p className="text-xs text-slate-500">
                  English Education Research &amp; Content Idea Hub
                </p>
              </div>
            </div>

            {/* 검색창 */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="논문 제목, 태그, 아이디어 검색..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-slate-400 transition"
              />
            </div>
          </div>

          {/* 탭 메뉴 */}
          <nav className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('research')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === 'research'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              연구 자료
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === 'research'
                    ? 'bg-slate-700 text-slate-200'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {SAMPLE_RESEARCH.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ideas')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === 'ideas'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
              콘텐츠 아이디어
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === 'ideas'
                    ? 'bg-slate-700 text-slate-200'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {ideas.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'research' ? (
          <section>
            {/* 태그 필터 */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
                <Tag className="w-3.5 h-3.5" />
                주제 필터:
              </span>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    selectedTag === tag
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* 연구 자료 카드 목록 */}
            {filteredResearch.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-500 text-sm">
                  검색 조건에 맞는 연구 자료가 없습니다.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredResearch.map((paper) => (
                  <article
                    key={paper.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                        <span className="font-medium text-slate-700">
                          {paper.journal}
                        </span>
                        <span>{paper.authors}</span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 leading-snug mb-3">
                        {paper.title}
                      </h2>

                      <p className="text-sm text-slate-600 leading-relaxed mb-4 line-clamp-3">
                        {paper.summary}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {paper.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedPaper(paper)}
                        className="text-sm font-semibold text-slate-900 hover:text-slate-600 transition"
                      >
                        상세 내용 보기 →
                      </button>

                      <a
                        href={paper.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                      >
                        원문 링크
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 작성 / 수정 폼 */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleSaveIdea}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm sticky top-28"
              >
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-slate-700" />
                  {editingId ? '아이디어 수정하기' : '새 콘텐츠 아이디어 작성'}
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      제목
                    </label>
                    <input
                      type="text"
                      required
                      value={ideaForm.title}
                      onChange={(e) =>
                        setIdeaForm((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      placeholder="예: AI 피드백 기반 영어 에세이 수업안"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      분류
                    </label>
                    <select
                      value={ideaForm.category}
                      onChange={(e) =>
                        setIdeaForm((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-slate-500"
                    >
                      <option value="수업 설계">수업 설계</option>
                      <option value="연구 노트">연구 노트</option>
                      <option value="교재 개발">교재 개발</option>
                      <option value="발표/칼럼 초고">발표/칼럼 초고</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      초고 및 메모
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={ideaForm.content}
                      onChange={(e) =>
                        setIdeaForm((prev) => ({
                          ...prev,
                          content: e.target.value,
                        }))
                      }
                      placeholder="수업 적용 방법, 연구 질문, 참고할 논문 아이디어를 자유롭게 적어보세요."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500 resize-y"
                    />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition"
                    >
                      {editingId ? '수정 완료' : '아이디어 저장'}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition"
                      >
                        취소
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>

            {/* 아이디어 목록 */}
            <div className="lg:col-span-7 space-y-4">
              {filteredIdeas.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <p className="text-slate-500 text-sm">
                    아직 등록된 아이디어가 없습니다. 왼쪽에서 새 아이디어를
                    작성해 보세요!
                  </p>
                </div>
              ) : (
                filteredIdeas.map((idea) => (
                  <article
                    key={idea.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-md">
                          {idea.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          {idea.updatedAt}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditIdea(idea)}
                          title="수정"
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteIdea(idea.id)}
                          title="삭제"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-2">
                      {idea.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {idea.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        )}
      </main>

      {/* 상세 열람 모달 */}
      {selectedPaper && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPaper(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  {selectedPaper.journal} · {selectedPaper.authors}
                </p>
                <h2 className="text-xl font-bold text-slate-900 leading-snug">
                  {selectedPaper.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-5">
              {selectedPaper.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed bg-slate-50 p-5 rounded-xl border border-slate-100 mb-6">
              <div>
                <h3 className="font-bold text-slate-900 mb-1">연구 요약</h3>
                <p>{selectedPaper.summary}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">상세 내용</h3>
                <p>{selectedPaper.details}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                닫기
              </button>
              <a
                href={selectedPaper.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
              >
                외부 논문/자료 열기
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 푸터 */}
      <footer className="border-t border-slate-200 bg-white py-5 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center text-xs text-slate-500">
          © 2026 영어교육 연구 아카이브 · Stage 1 (Vite + React + Tailwind CSS)
        </div>
      </footer>
    </div>
  );
}
