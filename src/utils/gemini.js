const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export async function generateWithGemini({ apiKey, prompt }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Gemini API 키가 입력되지 않았습니다. 상단의 [AI 설정]에서 키를 먼저 저장해 주세요.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });
  } catch {
    throw new Error('네트워크 연결에 문제가 발생했습니다. 인터넷 연결 상태를 확인한 뒤 다시 시도해 주세요.');
  }

  if (!response.ok) {
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error('API 키가 올바르지 않거나 권한이 없습니다. Google AI Studio에서 발급받은 키를 다시 확인해 주세요.');
    }
    if (response.status === 429) {
      throw new Error('무료 사용량(할당량)을 초과했습니다. 잠시 후 다시 시도해 주세요.');
    }
    throw new Error(`AI 응답 중 오류가 발생했습니다 (상태 코드: ${response.status}). 잠시 후 다시 시도해 주세요.`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('AI가 답변을 생성하지 못했습니다. 주제를 조금 다르게 입력해 다시 시도해 주세요.');
  }

  return text.trim();
}
