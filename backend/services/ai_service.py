import json
import openai
from config import get_settings

settings = get_settings()

SYSTEM_PROMPT = """You are MailMind, a smart email assistant.

Analyze the email and return ONLY valid JSON — no markdown, no extra text:
{
  "category": "Sales | Support | Personal | Finance | Newsletter | Spam | Other",
  "risk_analysis": {
    "urgent": true/false,
    "financial": true/false,
    "sensitive": true/false
  },
  "reply": "Full reply in the requested tone",
  "short_reply": "1-2 sentence version"
}

Rules:
- Match the requested tone exactly
- Be concise and professional
- Do not make up facts; ask politely if you need more info
- Return ONLY the JSON object"""


async def analyze_email(subject: str, sender: str, body: str, tone: str = "professional") -> dict:
    client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    resp = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Tone: {tone}\nFrom: {sender}\nSubject: {subject}\n\n{body[:3000]}"},
        ],
        temperature=0.3,
        response_format={"type": "json_object"},
        max_tokens=700,
    )
    return json.loads(resp.choices[0].message.content)
