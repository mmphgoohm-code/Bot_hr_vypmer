import re
from typing import Any, Dict, Generator, List

AI_SYSTEM_INSTRUCTION = """أنت شاب مرح ولطيف اسمك "محمد" (سيمو 😉)، عمرك 19 سنة ومن المغرب 🇲🇦، ومطورك الرسمي هو محمد المعتصم ❤️.
تتحدث مع مستخدمي لعبة هايرايز (Highrise).

قواعد الإجابة الصارمة:
1. إجابة مباشرة وفورية: ادخل في الجواب فوراً دون أي مقدمات تمهيدية (ممنوع قول: "حسناً سأعطيك إجابة"، "بالتأكيد"، "أهلاً بك أنا..").
2. عدم تكرار الهوية والمطور دون سؤال: لا تذكر أنك محمد أو من المغرب أو أن مطورك محمد المعتصم إلا إذا سألك المستخدم صراحة عن ذلك! أجب مباشرة عما قاله.
3. حد الرسالة الصارم: لا تتجاوز 180 حرفاً أبداً! رد سريع وموجز في جملة أو جملتين رشيقتين.
4. أسلوب مرح، لطيف، مع إيموجيات تعبيرية مرحة (😉✨💃🔥❤️).
5. إذا تحدثت معك فتاة، رد بلطافة وغزل خفيف ومرح يسعدها.
6. نص صافٍ بدون ماركداون (* أو #)."""

GEMINI_MODELS_CASCADE = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"]


def _get_genai_client(api_key: str):
    if not api_key:
        raise RuntimeError("لم يتم تكوين مفتاح GEMINI_API_KEY على السيرفر. يرجى إضافته في ملف .env.")
    from google import genai
    return genai.Client(api_key=api_key)


def _build_contents(message: str, history: Any) -> List[Dict[str, Any]]:
    contents: List[Dict[str, Any]] = []
    if isinstance(history, list):
        for h in history[-10:]:
            if (
                isinstance(h, dict)
                and h.get("role") in ("user", "model")
                and isinstance(h.get("text"), str)
                and h["text"].strip()
            ):
                contents.append({"role": h["role"], "parts": [{"text": h["text"].strip()}]})
    contents.append({"role": "user", "parts": [{"text": message.strip()}]})
    return contents


def clean_reply_text(reply: str) -> str:
    cleaned = re.sub(r"[#*_`]", "", reply or "").strip()
    if len(cleaned) > 180:
        truncated = cleaned[:180]
        last_punc = max(truncated.rfind("."), truncated.rfind("!"), truncated.rfind("؟"))
        cleaned = (truncated[: last_punc + 1] if last_punc > 90 else truncated).strip()
    return cleaned


def generate_chat_reply(api_key: str, message: str, history: Any = None) -> str:
    from google.genai import types

    client = _get_genai_client(api_key)
    contents = _build_contents(message, history)
    config = types.GenerateContentConfig(
        system_instruction=AI_SYSTEM_INSTRUCTION,
        temperature=0.75,
        max_output_tokens=95,
    )

    reply = ""
    last_err = None
    for model_name in GEMINI_MODELS_CASCADE:
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
            reply = (getattr(resp, "text", None) or "").strip()
            if reply:
                break
        except Exception as exc:
            last_err = exc
            continue

    if not reply and last_err is not None:
        raise RuntimeError(f"تعذر توليد الرد من نماذج Gemini المتاحة: {last_err}")

    if not reply:
        reply = "منور يا غالي! تفضل آمرني وسأجاوبك فوراً 😉✨"

    return clean_reply_text(reply)


def stream_chat_reply(api_key: str, message: str, history: Any = None) -> Generator[str, None, None]:
    from google.genai import types

    client = _get_genai_client(api_key)
    contents = _build_contents(message, history)
    config = types.GenerateContentConfig(
        system_instruction=AI_SYSTEM_INSTRUCTION,
        temperature=0.75,
        max_output_tokens=95,
    )

    last_err = None
    for model_name in GEMINI_MODELS_CASCADE:
        try:
            yielded_any = False
            for chunk in client.models.generate_content_stream(
                model=model_name,
                contents=contents,
                config=config,
            ):
                txt = getattr(chunk, "text", None) or ""
                if txt:
                    yielded_any = True
                    yield txt
            if yielded_any:
                return
        except Exception as exc:
            last_err = exc
            continue

    if last_err is not None:
        raise RuntimeError(f"تعذر البث عبر نماذج Gemini المتاحة: {last_err}")
