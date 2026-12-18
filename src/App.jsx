import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Database,
  ExternalLink,
  Lightbulb,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider } from './firebase';
import { INITIAL_IDEAS, SAMPLE_RESEARCH } from './data/sampleResearch';

export default function App() {
  const [activeTab, setActiveTab] = useState('research'); // 'research' | 'ideas'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('전체');
  const [selectedPaper, setSelectedPaper] = useState(null);

  // 인증 상태
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // Firestore 데이터 상태
  const [researchList, setResearchList] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // 연구 자료 작성/수정 폼 상태 (관리자 전용)
  const [showResearchForm, setShowResearchForm] = useState(false);
  const [editingResearchId, setEditingResearchId] = useState(null);
  const [researchForm, setResearchForm] = useState({
    title: '',
    authors: '',
    journal: '',
    summary: '',
    details: '',
    tagsInput: '',
    link: '',
  });

  // 콘텐츠 아이디어 작성/수정 폼 상태 (관리자 전용)
  const [ideaForm, setIdeaForm] = useState({
    title: '',
    category: '대학영어',
    content: '',
  });
  const [editingIdeaId, setEditingIdeaId] = useState(null);

  // 로그인 상태 감시
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Firestore 실시간 구독 (연구 자료 + 콘텐츠 아이디어)
  useEffect(() => {
    const qResearch = query(
      collection(db, 'research'),
      orderBy('createdAt', 'desc')
    );
    const unsubResearch = onSnapshot(
      qResearch,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setResearchList(items);
        setDataLoading(false);
      },
      (error) => {
        console.error('연구 자료 불러오기 오류:', error);
        setDataLoading(false);
      }
    );

    const qIdeas = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'));
    const unsubIdeas = onSnapshot(
      qIdeas,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setIdeas(items);
      },
      (error) => {
        console.error('아이디어 불러오기 오류:', error);
      }
    );

    return () => {
      unsubResearch();
      unsubIdeas();
    };
  }, []);

  // 구글 로그인 / 로그아웃
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('로그인 실패:', error);
      alert('로그인 중 오류가 발생했습니다. 팝업 차단이 되어 있지 않은지 확인해 주세요.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowResearchForm(false);
      setEditingResearchId(null);
      setEditingIdeaId(null);
    } catch (error) {
      console.error('로그아웃 실패:', error);
    }
  };

  // 샘플 데이터 Firestore에 한 번에 불러오기 (관리자 전용)
  const handleSeedSamples = async () => {
    if (!isAdmin || seeding) return;
    setSeeding(true);
    try {
      for (const item of SAMPLE_RESEARCH) {
        await addDoc(collection(db, 'research'), {
          title: item.title,
          authors: item.authors,
          journal: item.journal,
          summary: item.summary,
          details: item.details,
          tags: item.tags,
          link: item.link,
          createdAt: serverTimestamp(),
        });
      }
      for (const idea of INITIAL_IDEAS) {
        await addDoc(collection(db, 'ideas'), {
          title: idea.title,
          category: idea.category,
          content: idea.content,
          updatedAt: idea.updatedAt,
          createdAt: serverTimestamp(),
        });
      }
      alert('샘플 연구 자료와 아이디어가 Firestore에 저장되었습니다!');
    } catch (error) {
      console.error('샘플 데이터 저장 오류:', error);
      alert('샘플 데이터 저장에 실패했습니다. Firestore 보안 규칙을 확인해 주세요.');
    } finally {
      setSeeding(false);
    }
  };

  // Firestore가 비어 있으면 기본 샘플 데이터를 화면에 바로 표시
  const displayedResearch =
    researchList.length > 0 ? researchList : SAMPLE_RESEARCH;
  const displayedIdeas = ideas.length > 0 ? ideas : INITIAL_IDEAS;

  // 연구 자료 태그 목록 추출
  const allTags = useMemo(() => {
    const tagSet = new Set();
    displayedResearch.forEach((item) => {
      if (Array.isArray(item.tags)) {
        item.tags.forEach((t) => tagSet.add(t));
      }
    });
    return ['전체', ...Array.from(tagSet)];
  }, [displayedResearch]);

  // 연구 자료 필터링
  const filteredResearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayedResearch.filter((item) => {
      const tags = Array.isArray(item.tags) ? item.tags : [];
      const matchesTag = selectedTag === '전체' || tags.includes(selectedTag);
      const matchesQuery =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        (item.authors || '').toLowerCase().includes(q) ||
        tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [displayedResearch, searchQuery, selectedTag]);

  // 콘텐츠 아이디어 필터링
  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return displayedIdeas;
    return displayedIdeas.filter(
      (item) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.content || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
    );
  }, [displayedIdeas, searchQuery]);

  // 연구 자료 저장/수정
  const handleSaveResearch = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!researchForm.title.trim() || !researchForm.summary.trim()) return;

    const parsedTags = researchForm.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const payload = {
      title: researchForm.title.trim(),
      authors: researchForm.authors.trim() || '작성자 미상',
      journal: researchForm.journal.trim() || '연구 자료',
      summary: researchForm.summary.trim(),
      details: researchForm.details.trim() || researchForm.summary.trim(),
      tags: parsedTags.length > 0 ? parsedTags : ['#연구자료'],
      link: researchForm.link.trim() || 'https://scholar.google.com',
    };

    try {
      if (editingResearchId) {
        await updateDoc(doc(db, 'research', editingResearchId), payload);
        setEditingResearchId(null);
      } else {
        await addDoc(collection(db, 'research'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setResearchForm({
        title: '',
        authors: '',
        journal: '',
        summary: '',
        details: '',
        tagsInput: '',
        link: '',
      });
      setShowResearchForm(false);
    } catch (error) {
      console.error('연구 자료 저장 오류:', error);
      alert('저장에 실패했습니다. Firestore 보안 규칙을 확인해 주세요.');
    }
  };

  const handleEditResearch = (paper) => {
    setEditingResearchId(paper.id);
    setResearchForm({
      title: paper.title || '',
      authors: paper.authors || '',
      journal: paper.journal || '',
      summary: paper.summary || '',
      details: paper.details || '',
      tagsInput: Array.isArray(paper.tags) ? paper.tags.join(', ') : '',
      link: paper.link || '',
    });
    setShowResearchForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteResearch = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm('이 연구 자료를 삭제하시겠습니까?')) return;
    try {
      await deleteDoc(doc(db, 'research', id));
      if (selectedPaper?.id === id) setSelectedPaper(null);
    } catch (error) {
      console.error('연구 자료 삭제 오류:', error);
      alert('삭제에 실패했습니다.');
    }
  };

  // 콘텐츠 아이디어 저장/수정
  const handleSaveIdea = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!ideaForm.title.trim() || !ideaForm.content.trim()) return;

    const today = new Date().toISOString().slice(0, 10);

    try {
      if (editingIdeaId) {
        await updateDoc(doc(db, 'ideas', editingIdeaId), {
          title: ideaForm.title.trim(),
          category: ideaForm.category,
          content: ideaForm.content.trim(),
          updatedAt: today,
        });
        setEditingIdeaId(null);
      } else {
        await addDoc(collection(db, 'ideas'), {
          title: ideaForm.title.trim(),
          category: ideaForm.category,
          content: ideaForm.content.trim(),
          updatedAt: today,
          createdAt: serverTimestamp(),
        });
      }
      setIdeaForm({ title: '', category: '대학영어', content: '' });
    } catch (error) {
      console.error('아이디어 저장 오류:', error);
      alert('저장에 실패했습니다. Firestore 보안 규칙을 확인해 주세요.');
    }
  };

  const handleEditIdea = (idea) => {
    setEditingIdeaId(idea.id);
    setIdeaForm({
      title: idea.title || '',
      category: idea.category || '수업 설계',
      content: idea.content || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteIdea = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm('이 아이디어를 삭제하시겠습니까?')) return;
    try {
      await deleteDoc(doc(db, 'ideas', id));
      if (editingIdeaId === id) {
        setEditingIdeaId(null);
        setIdeaForm({ title: '', category: '대학영어', content: '' });
      }
    } catch (error) {
      console.error('아이디어 삭제 오류:', error);
      alert('삭제에 실패했습니다.');
    }
  };

  const handleCancelIdeaEdit = () => {
    setEditingIdeaId(null);
    setIdeaForm({ title: '', category: '대학영어', content: '' });
  };

  return (
    <div className="min-h-screen bg-emerald-50 text-slate-900 flex flex-col">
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

            {/* 검색창 + 관리자 로그인 버튼 */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64 md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="논문 제목, 태그, 아이디어 검색..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-slate-400 transition"
                />
              </div>

              {!authLoading &&
                (user ? (
                  <div className="flex items-center justify-between sm:justify-start gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <ShieldCheck
                        className={`w-4 h-4 ${
                          isAdmin ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                      />
                      {isAdmin ? '관리자' : '일반 계정'}
                    </span>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-white transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      로그아웃
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    관리자 로그인
                  </button>
                ))}
            </div>
          </div>

          {/* 탭 메뉴 */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
            <nav className="flex gap-2">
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
                  {researchList.length}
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

            {/* 관리자 전용: 샘플 데이터 불러오기 작은 버튼 */}
            {isAdmin && (
              <button
                type="button"
                onClick={handleSeedSamples}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-medium transition disabled:opacity-50"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? '불러오는 중...' : '샘플 데이터 불러오기'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {user && !isAdmin && (
          <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm">
            현재 로그인된 계정(<strong>{user.email}</strong>)은 열람 전용입니다.
            자료 작성 및 수정은 지정된 관리자 계정으로만 가능합니다.
          </div>
        )}

        {activeTab === 'research' ? (
          <section>
            {/* 태그 필터 + 관리자 새 연구 추가 버튼 */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex flex-wrap items-center gap-2">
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

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingResearchId(null);
                    setResearchForm({
                      title: '',
                      authors: '',
                      journal: '',
                      summary: '',
                      details: '',
                      tagsInput: '',
                      link: '',
                    });
                    setShowResearchForm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  {showResearchForm ? '입력창 닫기' : '새 연구 자료 등록'}
                </button>
              )}
            </div>

            {/* 관리자 전용: 연구 자료 등록/수정 폼 */}
            {isAdmin && showResearchForm && (
              <form
                onSubmit={handleSaveResearch}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-6 space-y-4"
              >
                <h2 className="text-base font-bold text-slate-900">
                  {editingResearchId ? '연구 자료 수정' : '새 연구 자료 등록'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      논문 / 연구 제목 *
                    </label>
                    <input
                      type="text"
                      required
                      value={researchForm.title}
                      onChange={(e) =>
                        setResearchForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="예: 대학 교양 영어 수업에서의 에듀테크 활용 연구"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      저자 및 연도
                    </label>
                    <input
                      type="text"
                      value={researchForm.authors}
                      onChange={(e) =>
                        setResearchForm((p) => ({
                          ...p,
                          authors: e.target.value,
                        }))
                      }
                      placeholder="예: 홍길동 (2026)"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      학술지 / 출처
                    </label>
                    <input
                      type="text"
                      value={researchForm.journal}
                      onChange={(e) =>
                        setResearchForm((p) => ({
                          ...p,
                          journal: e.target.value,
                        }))
                      }
                      placeholder="예: 한국영어교육학회지"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      태그 (쉼표로 구분)
                    </label>
                    <input
                      type="text"
                      value={researchForm.tagsInput}
                      onChange={(e) =>
                        setResearchForm((p) => ({
                          ...p,
                          tagsInput: e.target.value,
                        }))
                      }
                      placeholder="예: #에듀테크, #영어쓰기, #AI튜터"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      외부 링크 (Google Drive, 논문 URL)
                    </label>
                    <input
                      type="url"
                      value={researchForm.link}
                      onChange={(e) =>
                        setResearchForm((p) => ({ ...p, link: e.target.value }))
                      }
                      placeholder="https://..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      핵심 요약 *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={researchForm.summary}
                      onChange={(e) =>
                        setResearchForm((p) => ({
                          ...p,
                          summary: e.target.value,
                        }))
                      }
                      placeholder="카드에 표시될 간단한 요약을 입력하세요."
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      상세 내용 (모달 열람용)
                    </label>
                    <textarea
                      rows={3}
                      value={researchForm.details}
                      onChange={(e) =>
                        setResearchForm((p) => ({
                          ...p,
                          details: e.target.value,
                        }))
                      }
                      placeholder="연구 방법, 대상, 주요 결과 등 자세한 내용을 입력하세요."
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResearchForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
                  >
                    {editingResearchId ? '수정 저장' : '등록하기'}
                  </button>
                </div>
              </form>
            )}

            {/* 연구 자료 카드 목록 */}
            {dataLoading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-500 text-sm">
                  데이터를 불러오는 중입니다...
                </p>
              </div>
            ) : filteredResearch.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
                <p className="text-slate-500 text-sm">
                  표시할 연구 자료가 없습니다.
                </p>
                {isAdmin && researchList.length === 0 && (
                  <p className="text-xs text-slate-400">
                    상단의 <strong>샘플 데이터 불러오기</strong> 버튼을 누르면
                    기본 연구 자료 4건을 바로 채울 수 있습니다.
                  </p>
                )}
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
                        <div className="flex items-center gap-2">
                          <span>{paper.authors}</span>
                          {isAdmin && (
                            <div className="flex items-center gap-0.5 ml-1">
                              <button
                                type="button"
                                onClick={() => handleEditResearch(paper)}
                                title="수정"
                                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteResearch(paper.id)}
                                title="삭제"
                                className="p-1 text-slate-400 hover:text-red-600 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 leading-snug mb-3">
                        {paper.title}
                      </h2>

                      <p className="text-sm text-slate-600 leading-relaxed mb-4 line-clamp-3">
                        {paper.summary}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {(paper.tags || []).map((tag) => (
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
            {/* 관리자 전용: 작성 / 수정 폼 */}
            {isAdmin && (
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSaveIdea}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm sticky top-28"
                >
                  <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-slate-700" />
                    {editingIdeaId
                      ? '아이디어 수정하기'
                      : '새 콘텐츠 아이디어 작성'}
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
                        <option value="초등영어">초등영어</option>
                        <option value="중등영어">중등영어</option>
                        <option value="대학영어">대학영어</option>
                        <option value="예비교사 교육">예비교사 교육</option>
                        <option value="수업 설계 · 교재">수업 설계 · 교재</option>
                        <option value="연구 노트">연구 노트</option>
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
                        {editingIdeaId ? '수정 완료' : '아이디어 저장'}
                      </button>
                      {editingIdeaId && (
                        <button
                          type="button"
                          onClick={handleCancelIdeaEdit}
                          className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition"
                        >
                          취소
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* 아이디어 목록 */}
            <div
              className={`${
                isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'
              } space-y-4`}
            >
              {filteredIdeas.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <p className="text-slate-500 text-sm">
                    아직 등록된 아이디어가 없습니다.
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

                      {isAdmin && (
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
                      )}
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
              {(selectedPaper.tags || []).map((tag) => (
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
          © 2026 영어교육 연구 아카이브 · Firebase Firestore &amp; Auth 연동
        </div>
      </footer>
    </div>
  );
}
