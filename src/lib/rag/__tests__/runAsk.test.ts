import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/rag/retrieve", () => ({
  retrieve: vi.fn(),
}));

import { LOCALES } from "@/lib/locale";
import { answerLanguageInstruction, askClaude, runAsk } from "@/lib/rag/ask";
import { ASK_INSTRUCTIONS, CHAT_MODEL, ASK_MAX_TOKENS, REFUSAL } from "@/lib/rag/constants";
import { retrieve } from "@/lib/rag/retrieve";

function jsonResponse(
  payload: unknown,
  init: { ok?: boolean; status?: number } = {},
) {
  const body = new TextEncoder().encode(JSON.stringify(payload));
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    arrayBuffer: async () =>
      body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
  };
}

describe("runAsk", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("abstains when retrieve returns no rows", async () => {
    vi.mocked(retrieve).mockResolvedValue([]);
    const result = await runAsk("Secret recipe?", "key");
    expect(result.answer).toBe(REFUSAL);
    expect(result.citations).toEqual([]);
  });

  it("asks Claude with retrieved context", async () => {
    vi.mocked(retrieve).mockResolvedValue([
      {
        content: "Marc lives in Barcelona.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.2,
      },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: "Marc is based in Barcelona (about.md)." }],
          stop_reason: "end_turn",
        }),
      ),
    );
    const result = await runAsk("Where is Marc based?", "key", "es");
    expect(result.answer).toMatch(/Barcelona/);
    expect(result.citations[0]?.source_path).toBe("about.md");
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body));
    expect(body.system[0].text).toBe(ASK_INSTRUCTIONS);
    expect(body.system[1].text).toContain("[source_path: about.md]");
    expect(body.system[2].text).toBe(answerLanguageInstruction("es"));
    expect(body.system[2].text).toContain("Answer in Spanish");
    expect(body.system[2].text).toContain("does not change the reply language");
    expect(body.system[2].text).toContain("English filenames");
    expect(body.system[2].text).toContain(REFUSAL);
    expect(body.messages[0].content).toEqual([
      { type: "text", text: "Where is Marc based?" },
      { type: "text", text: answerLanguageInstruction("es") },
    ]);
  });

  it("abstains when the model names no retrieved source", async () => {
    vi.mocked(retrieve).mockResolvedValue([
      {
        content: "Marc lives in Barcelona.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.2,
      },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: "Marc builds language apps." }],
          stop_reason: "end_turn",
        }),
      ),
    );
    const result = await runAsk("What does Marc build?", "key", "es");
    expect(result.answer).toBe(REFUSAL);
    expect(result.citations).toEqual([]);
  });

  it("abstains when the model names a path that was not retrieved", async () => {
    vi.mocked(retrieve).mockResolvedValue([
      {
        content: "Marc lives in Barcelona.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.2,
      },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: "See secret.md." }],
          stop_reason: "end_turn",
        }),
      ),
    );
    const result = await runAsk("Where is the secret?", "key");
    expect(result.answer).toBe(REFUSAL);
    expect(result.citations).toEqual([]);
  });

  it("keeps the English abstain sentence when the page locale is not English", async () => {
    vi.mocked(retrieve).mockResolvedValue([]);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const result = await runAsk("¿Cuál es la receta secreta?", "key", "es");
    expect(result.answer).toBe(REFUSAL);
    expect(result.citations).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("follow-up questions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("retrieves for the earlier question too and shows it to the model", async () => {
    const row = (source_path: string) => ({ content: "x", source_path, chunk_index: 0, distance: 0.2 });
    vi.mocked(retrieve).mockImplementation(async (question) =>
      question.includes("Wordkeep") ? [row("work/wordkeep.md")] : [row("skills.md")],
    );
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        content: [{ type: "text", text: "React and Hono (work/wordkeep.md)." }],
        stop_reason: "end_turn",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await runAsk("What stack does it use?", "key", "en", ["What is Wordkeep?"]);
    expect(result.citations.map((item) => item.source_path)).toEqual(["work/wordkeep.md"]);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0].content[0].text).toContain("- What is Wordkeep?");
    expect(body.messages[0].content[1].text).toBe("What stack does it use?");
  });
});

describe("askClaude", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Sonnet 5.6", () => {
    expect(CHAT_MODEL).toBe("claude-sonnet-5-6");
  });

  it("tries once more after an overload or a dropped connection", async () => {
    const ok = jsonResponse({ content: [{ type: "text", text: "Yes." }], stop_reason: "end_turn" });
    const overloaded = jsonResponse({ error: { message: "overloaded" } }, { ok: false, status: 529 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(overloaded)
      .mockResolvedValueOnce(ok)
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(ok);
    vi.stubGlobal("fetch", fetchMock);
    await expect(askClaude("key", "q", "ctx")).resolves.toBe("Yes.");
    await expect(askClaude("key", "q", "ctx")).resolves.toBe("Yes.");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("does not repeat a request the API rejected", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: { message: "bad" } }, { ok: false, status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(askClaude("key", "q", "ctx")).rejects.toThrow("bad");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("turns a safety decline into the abstain", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ content: [], stop_reason: "refusal" })),
    );
    await expect(askClaude("key", "q", "ctx")).resolves.toBe(REFUSAL);
  });

  it("surfaces Anthropic HTTP failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ error: { message: "boom" } }, { ok: false, status: 500 }),
      ),
    );
    await expect(askClaude("key", "q", "ctx")).rejects.toThrow(/boom/);
  });

  it("passes the locale into the model instructions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        content: [{ type: "text", text: "D'accord." }],
        stop_reason: "end_turn",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await askClaude("key", "Où est basé Marc ?", "ctx", "fr");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.system.at(-1).text).toBe(answerLanguageInstruction("fr"));
    expect(body.system.at(-1).text).toContain("Answer in French");
    expect(body.system[1].text).toContain("Context:");
    expect(body.messages[0].content).toEqual([
      { type: "text", text: "Où est basé Marc ?" },
      { type: "text", text: answerLanguageInstruction("fr") },
    ]);

    await askClaude("key", "q", "ctx");
    const fallback = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(fallback.system.at(-1).text).toBe(answerLanguageInstruction("en"));
    expect(fallback.messages[0].content.at(-1).text).toContain("Answer in English");
  });

  it("reserves output budget and keeps effort low so answers are not cut mid-sentence", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        content: [{ type: "text", text: "Marc builds Wordkeep (projects.md)." }],
        stop_reason: "end_turn",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await askClaude("key", "What is Wordkeep?", "ctx");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.max_tokens).toBe(ASK_MAX_TOKENS);
    expect(body.max_tokens).toBeGreaterThanOrEqual(4096);
    // Sonnet 5.6 rejects `between_tools` and `disabled` with a 400.
    expect(body).not.toHaveProperty("thinking");
    expect(body.output_config).toEqual({ effort: "low" });
  });

  it("refuses a max_tokens stop instead of returning a clipped answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: "- Es un C" }],
          stop_reason: "max_tokens",
        }),
      ),
    );
    await expect(askClaude("key", "q", "ctx")).rejects.toThrow(
      /output limit before finishing/,
    );
  });

  it("repairs ISO-8859-2 Spanish mojibake before returning", async () => {
    const answer = "Sí, Marc está abierto a puestos en remoto (about.md).";
    const mangled = new TextDecoder("iso-8859-2").decode(
      new TextEncoder().encode(answer),
    );
    expect(mangled).toContain("estĂĄ");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: mangled }],
          stop_reason: "end_turn",
        }),
      ),
    );
    await expect(askClaude("key", "¿Marc acepta remoto?", "ctx", "es")).resolves.toBe(
      answer,
    );
  });

  it("decodes Anthropic JSON as UTF-8 bytes even when accents are present", async () => {
    const answer = "Sí, Marc está abierto. Página único público.";
    const utf8Body = new TextEncoder().encode(
      JSON.stringify({
        content: [{ type: "text", text: answer }],
        stop_reason: "end_turn",
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        arrayBuffer: async () =>
          utf8Body.buffer.slice(
            utf8Body.byteOffset,
            utf8Body.byteOffset + utf8Body.byteLength,
          ),
      }),
    );
    await expect(askClaude("key", "q", "ctx", "es")).resolves.toBe(answer);
  });

  it("leaves already-correct accented answers unchanged", async () => {
    const answer = "Sí, Marc está abierto a puestos en remoto (about.md).";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          content: [{ type: "text", text: answer }],
          stop_reason: "end_turn",
        }),
      ),
    );
    await expect(askClaude("key", "q", "ctx", "es")).resolves.toBe(answer);
  });

  it("keeps the page language when the question is written in another language", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        content: [{ type: "text", text: "Marc lives in Barcelona (about.md)." }],
        stop_reason: "end_turn",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await askClaude("key", "¿Dónde vive Marc?", "Marc lives in Barcelona.", "en");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    const language = answerLanguageInstruction("en");
    expect(body.system.at(-1).text).toBe(language);
    expect(language).toContain("Answer in English");
    expect(language).toContain("does not change the reply language");
    expect(body.messages[0].content[0].text).toBe("¿Dónde vive Marc?");
    expect(body.messages[0].content.at(-1).text).toBe(language);
    expect(JSON.stringify(body)).not.toContain("locale=en");
  });

  it("names every shipped locale without copying the locale token into the prompt", () => {
    for (const locale of LOCALES) {
      const text = answerLanguageInstruction(locale);
      expect(text.startsWith("Answer in ")).toBe(true);
      expect(text).toContain("does not change the reply language");
      expect(text).toContain("English filenames");
      expect(text).toContain(REFUSAL);
      expect(text).not.toContain(`locale=${locale}`);
      expect(text).not.toContain(` ${locale}.`);
    }
    expect(answerLanguageInstruction("de")).not.toBe(answerLanguageInstruction("en"));
    expect(answerLanguageInstruction()).toBe(answerLanguageInstruction("en"));
  });
});
