import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { PortfolioAsk } from "@/components/PortfolioAsk";
import { copy } from "@/data/copy";


function jsonResponse(payload: unknown, init: { ok?: boolean; status?: number } = {}) {
  const body = new TextEncoder().encode(JSON.stringify(payload));
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    arrayBuffer: async () =>
      body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
  };
}

const strings = {
  title: copy.en.askTitle,
  lede: copy.en.askLede,
  placeholder: copy.en.askPlaceholder,
  submit: copy.en.askSubmit,
  busy: copy.en.askBusy,
  empty: copy.en.askEmpty,
  error: copy.en.askError,
  retry: "Try again",
  unavailable: copy.en.askUnavailable,
  abstain: copy.en.askAbstain,
  abstainContact: copy.en.contactTitle,
  abstainCv: copy.en.cvCta,
  citations: copy.en.askCitations,
  samplesLabel: copy.en.askSamplesLabel,
  samples: copy.en.askSamples,
  sourcesLabel: copy.en.askSourcesLabel,
  sourcesEmpty: copy.en.askSourcesEmpty,
  sourcesUnavailable: copy.en.askSourcesUnavailable,
};

configure({ defaultIgnore: "script, style, .vh" });
afterAll(() => configure({ defaultIgnore: "script, style" }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PortfolioAsk", () => {
  it("renders sample prompts and has no serious a11y violations", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ files: ["about.md"], embedding_model: "local/x" })),
    );
    const { container } = render(<PortfolioAsk strings={strings} />);
    expect(screen.getByRole("heading", { level: 1, name: copy.en.askTitle })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.en.askSamples[0] })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("about.md")).toBeInTheDocument());
    expect(await axe(container)).toHaveNoViolations();
  });

  it("keeps indexed sources collapsed by default and reveals them on demand", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({
            files: ["about.md", "experience.md", "work/embedded-rag.md"],
            embedding_model: "local/x",
          })),
    );
    const { container } = render(<PortfolioAsk strings={strings} />);
    const sources = await waitFor(() => {
      const node = container.querySelector("details.ask-sources");
      expect(node).not.toBeNull();
      return node as HTMLDetailsElement;
    });
    expect(sources.open).toBe(false);
    expect(screen.getByText("3")).toBeInTheDocument();
    await user.click(screen.getByText(copy.en.askSourcesLabel));
    expect(sources.open).toBe(true);
    expect(screen.getByText("work/embedded-rag.md")).toBeVisible();
  });

  it("hides the sources disclosure in the floating widget variant", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ files: ["about.md"], embedding_model: "local/x" })),
    );
    const { container } = render(<PortfolioAsk strings={strings} variant="widget" />);
    expect(container.querySelector("details.ask-sources")).toBeNull();
    expect(screen.queryByText(copy.en.askSourcesLabel)).not.toBeInTheDocument();
  });

  it("shows the localized askError instead of English API machine text", async () => {
    const user = userEvent.setup();
    const es = {
      title: copy.es.askTitle,
      lede: copy.es.askLede,
      placeholder: copy.es.askPlaceholder,
      submit: copy.es.askSubmit,
      busy: copy.es.askBusy,
      empty: copy.es.askEmpty,
      error: copy.es.askError,
      retry: "Reintentar",
      unavailable: copy.es.askUnavailable,
      abstain: copy.es.askAbstain,
      abstainContact: copy.es.contactTitle,
      abstainCv: copy.es.cvCta,
      citations: copy.es.askCitations,
      samplesLabel: copy.es.askSamplesLabel,
      samples: copy.es.askSamples,
      sourcesLabel: copy.es.askSourcesLabel,
      sourcesEmpty: copy.es.askSourcesEmpty,
      sourcesUnavailable: copy.es.askSourcesUnavailable,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({ error: "request failed" }, { ok: false, status: 500 });
      }),
    );
    render(<PortfolioAsk strings={es} locale="es" />);
    await user.click(screen.getByRole("button", { name: copy.es.askSamples[0] }));
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.es.askError);
    expect(screen.queryByText("request failed")).not.toBeInTheDocument();
  });

  it("shows the localized unavailable string on a 503 Ask response", async () => {
    const user = userEvent.setup();
    const de = {
      title: copy.de.askTitle,
      lede: copy.de.askLede,
      placeholder: copy.de.askPlaceholder,
      submit: copy.de.askSubmit,
      busy: copy.de.askBusy,
      empty: copy.de.askEmpty,
      error: copy.de.askError,
      retry: "Erneut versuchen",
      unavailable: copy.de.askUnavailable,
      abstain: copy.de.askAbstain,
      abstainContact: copy.de.contactTitle,
      abstainCv: copy.de.cvCta,
      citations: copy.de.askCitations,
      samplesLabel: copy.de.askSamplesLabel,
      samples: copy.de.askSamples,
      sourcesLabel: copy.de.askSourcesLabel,
      sourcesEmpty: copy.de.askSourcesEmpty,
      sourcesUnavailable: copy.de.askSourcesUnavailable,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/rag-sources")) {
          return jsonResponse({ files: [], embedding_model: "local/x" });
        }
        return jsonResponse({ error: "DATABASE_URL is not configured" }, { ok: false, status: 503 });
      }),
    );
    render(<PortfolioAsk strings={de} locale="de" variant="widget" />);
    await user.click(screen.getByRole("button", { name: copy.de.askSamples[0] }));
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.de.askUnavailable);
    expect(screen.queryByText("DATABASE_URL is not configured")).not.toBeInTheDocument();
  });

  it("posts a question and shows the answer with citations", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/rag-sources")) {
        return jsonResponse({ files: ["projects.md"], embedding_model: "local/x" });
      }
      expect(init?.method).toBe("POST");
      return jsonResponse({
            answer: "Embedded RAG is classic retrieval-augmented generation.",
            citations: [{ source_path: "work/embedded-rag.md", chunk_index: 0, distance: 0.12 }],
            embedding_model: "local/x",
            chat_model: "claude-sonnet-5-6",
            run_id: null,
          });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<PortfolioAsk strings={strings} locale="es" />);
    await user.type(screen.getByPlaceholderText(copy.en.askPlaceholder), "What is Embedded RAG?");
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    expect(
      await screen.findByText("Embedded RAG is classic retrieval-augmented generation."),
    ).toBeInTheDocument();
    expect(screen.getByText("work/embedded-rag.md")).toBeInTheDocument();
    const askCall = fetchMock.mock.calls.find(([input]) => String(input).includes("/api/ask"));
    expect(JSON.parse(String(askCall?.[1]?.body))).toEqual({
      question: "What is Embedded RAG?",
      locale: "es",
    });
  });

  it("renders accented Spanish answers from UTF-8 JSON without mojibake", async () => {
    const user = userEvent.setup();
    const answer =
      "Sí, Marc está abierto. Consulta la página; el único correo público.";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({
          answer,
          citations: [{ source_path: "about.md", chunk_index: 0, distance: 0.1 }],
          embedding_model: "local/x",
          chat_model: "claude-sonnet-5-6",
          run_id: null,
        });
      }),
    );
    const es = {
      ...strings,
      title: copy.es.askTitle,
      lede: copy.es.askLede,
      placeholder: copy.es.askPlaceholder,
      submit: copy.es.askSubmit,
      busy: copy.es.askBusy,
      empty: copy.es.askEmpty,
      error: copy.es.askError,
      retry: "Reintentar",
      unavailable: copy.es.askUnavailable,
      abstain: copy.es.askAbstain,
      abstainContact: copy.es.contactTitle,
      abstainCv: copy.es.cvCta,
      citations: copy.es.askCitations,
      samplesLabel: copy.es.askSamplesLabel,
      samples: copy.es.askSamples,
      sourcesLabel: copy.es.askSourcesLabel,
      sourcesEmpty: copy.es.askSourcesEmpty,
      sourcesUnavailable: copy.es.askSourcesUnavailable,
    };
    render(<PortfolioAsk strings={es} locale="es" variant="widget" />);
    await user.type(screen.getByPlaceholderText(copy.es.askPlaceholder), "¿Marc acepta remoto?");
    await user.click(screen.getByRole("button", { name: copy.es.askSubmit }));
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(screen.queryByText(/Ă|Ã/)).not.toBeInTheDocument();
  });

  it("repairs ISO-8859-2 Spanish mojibake before showing the answer", async () => {
    const user = userEvent.setup();
    const answer = "Sí, Marc está abierto. Consulta la página; el único correo público.";
    const mangled = new TextDecoder("iso-8859-2").decode(new TextEncoder().encode(answer));
    expect(mangled).toContain("estĂĄ");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({
          answer: mangled,
          citations: [{ source_path: "about.md", chunk_index: 0, distance: 0.1 }],
          embedding_model: "local/x",
          chat_model: "claude-sonnet-5-6",
          run_id: null,
        });
      }),
    );
    render(<PortfolioAsk strings={strings} locale="es" variant="widget" />);
    await user.type(screen.getByPlaceholderText(copy.en.askPlaceholder), "¿Marc acepta remoto?");
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(screen.queryByText(/estĂ/)).not.toBeInTheDocument();
  });

  it("shows a localized abstain and sends the earlier question with a follow-up", async () => {
    const onSourceNavigate = vi.fn();
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      void url;
      void init;
      return Promise.resolve(
        jsonResponse({
          answer: "The answer is not in the documents.",
          citations: [],
          embedding_model: "local/x",
          chat_model: "claude",
          run_id: null,
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <PortfolioAsk
        strings={{
          ...strings,
          abstain: copy.es.askAbstain,
          abstainContact: copy.es.contactTitle,
          abstainCv: copy.es.cvCta,
        }}
        onSourceNavigate={onSourceNavigate}
        locale="es"
        variant="widget"
      />,
    );
    const input = screen.getByRole("textbox", { name: copy.en.askPlaceholder });
    await user.type(input, "Primera{Enter}");
    const mail = await screen.findByRole("link", { name: "developer@marcfors.com" });
    expect(mail).toHaveAttribute("href", "mailto:developer@marcfors.com");
    expect(mail.closest("article")).toHaveTextContent(copy.es.askAbstain);
    const contact = screen.getByRole("link", { name: copy.es.contactTitle });
    expect(contact.getAttribute("href")).toMatch(/^\/es\/?#contact$/);
    expect(screen.getByRole("link", { name: copy.es.cvCta })).toHaveAttribute("href", "/es/cv#cv-download");
    await user.click(contact);
    expect(onSourceNavigate).toHaveBeenCalledOnce();
    expect(screen.queryByText(/not in the documents/)).not.toBeInTheDocument();
    await user.type(input, "Segunda{Enter}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
    expect(bodies[0]).toEqual({ question: "Primera", locale: "es" });
    expect(bodies[1]).toEqual({ question: "Segunda", locale: "es", previous: ["Primera"] });
  });

  it("returns the caret to the composer after a typed send on a fine pointer", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({
            answer: "Madrid.",
            citations: [],
            embedding_model: "local/x",
            chat_model: "claude",
            run_id: null,
          })),
    );
    render(<PortfolioAsk strings={strings} variant="widget" />);
    const input = screen.getByRole("textbox", { name: copy.en.askPlaceholder });
    await user.click(input);
    expect(input).toHaveFocus();
    await user.type(input, "Where does Marc live?");
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    expect(await screen.findByText("Madrid.")).toBeInTheDocument();
    expect(input).toHaveFocus();
  });

  it("blurs the composer after send when the pointer is coarse", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("pointer: coarse"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({
            answer: "Madrid.",
            citations: [],
            embedding_model: "local/x",
            chat_model: "claude",
            run_id: null,
          })),
    );
    try {
      render(<PortfolioAsk strings={strings} variant="widget" />);
      const input = screen.getByRole("textbox", { name: copy.en.askPlaceholder });
      await user.click(input);
      await user.type(input, "Where does Marc live?");
      await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
      expect(await screen.findByText("Madrid.")).toBeInTheDocument();
      expect(input).not.toHaveFocus();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("renders markdown in assistant answers", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({
              answer: "Marc works on **agents**.\n\n- **Focus:** LLM tooling (about.md).",
              citations: [{ source_path: "about.md", chunk_index: 0, distance: 0.2 }],
              embedding_model: "local/x",
              chat_model: "claude-sonnet-5-6",
              run_id: null,
            });
      }),
    );
    render(<PortfolioAsk strings={strings} />);
    await user.type(screen.getByPlaceholderText(copy.en.askPlaceholder), "Who is Marc?");
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    expect(await screen.findByText("agents")).toBeInTheDocument();
    expect(screen.getByText("agents").tagName).toBe("STRONG");
    expect(screen.getByText("Focus:")).toBeInTheDocument();
    expect(screen.getByText("Focus:").closest("li")).not.toBeNull();
  });

  it("scrolls the thread without smooth motion when reduced motion is requested", async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = () => {};
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({
              answer: "Marc works on agents.",
              citations: [],
              embedding_model: "local/x",
              chat_model: "claude",
              run_id: null,
            });
      }),
    );
    try {
      render(<PortfolioAsk strings={strings} />);
      await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
      await screen.findByText("Marc works on agents.");
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", behavior: "auto" });
      expect(
        scrollIntoView.mock.calls.every((call) => {
          const options = call[0];
          return typeof options === "object" && options !== null && options.behavior === "auto";
        }),
      ).toBe(true);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("smooth-scrolls the thread when reduced motion is not requested", async () => {
    Element.prototype.scrollIntoView = () => {};
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ files: [], embedding_model: "local/x" })),
    );
    try {
      render(<PortfolioAsk strings={strings} />);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", behavior: "smooth" });
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("collapses sample prompts in the widget once a question is asked", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({
            answer: "Embedded RAG retrieves portfolio pages.",
            citations: [],
            embedding_model: "local/x",
            chat_model: "claude",
            run_id: null,
          })),
    );
    render(<PortfolioAsk strings={strings} variant="widget" />);
    expect(screen.getByRole("button", { name: copy.en.askSamples[0] })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
    expect(await screen.findByText("Embedded RAG retrieves portfolio pages.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: copy.en.askSamples[0] })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.en.askSamplesLabel, expanded: false }));
    expect(screen.getByRole("button", { name: copy.en.askSamples[0] })).toBeInTheDocument();
  });

  it("keeps sample prompts on the Ask page after an answer", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes("/api/rag-sources")) {
          return jsonResponse({ files: ["about.md"], embedding_model: "local/x" });
        }
        return jsonResponse({
          answer: "Marc is based in Barcelona.",
          citations: [],
          embedding_model: "local/x",
          chat_model: "claude",
          run_id: null,
        });
      }),
    );
    render(<PortfolioAsk strings={strings} />);
    await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
    expect(await screen.findByText("Marc is based in Barcelona.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.en.askSamples[0] })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: copy.en.askSamplesLabel })).not.toBeInTheDocument();
  });

  it("scrolls the widget thread and does not scroll the page", async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = () => {};
    Element.prototype.scrollTo = () => {};
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    const scrollTo = vi.spyOn(Element.prototype, "scrollTo").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({
            answer: "Barcelona.",
            citations: [],
            embedding_model: "local/x",
            chat_model: "claude",
            run_id: null,
          })),
    );
    try {
      render(<PortfolioAsk strings={strings} variant="widget" />);
      await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
      expect(await screen.findByText("Barcelona.")).toBeInTheDocument();
      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(
        scrollTo.mock.instances.some(
          (node) => node instanceof Element && node.classList.contains("ask-thread"),
        ),
      ).toBe(true);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("does not pull the widget thread back down while a reply is being read", async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = () => {};
    Element.prototype.scrollTo = () => {};
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    const scrollTo = vi.spyOn(Element.prototype, "scrollTo").mockImplementation(() => {});
    let resolveAsk: (value: ReturnType<typeof jsonResponse>) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<ReturnType<typeof jsonResponse>>((resolve) => {
            resolveAsk = resolve;
          }),
      ),
    );
    try {
      render(<PortfolioAsk strings={strings} variant="widget" />);
      await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
      expect(await screen.findByText(copy.en.askBusy, { selector: ".ask-busy" })).toBeInTheDocument();
      scrollTo.mockClear();
      scrollIntoView.mockClear();
      const thread = document.querySelector(".ask-thread");
      expect(thread).not.toBeNull();
      Object.defineProperty(thread, "scrollHeight", { configurable: true, value: 800 });
      Object.defineProperty(thread, "clientHeight", { configurable: true, value: 200 });
      Object.defineProperty(thread, "scrollTop", { configurable: true, value: 0 });
      fireEvent.scroll(thread!);
      resolveAsk(jsonResponse({
        answer: "Later.",
        citations: [],
        embedding_model: "local/x",
        chat_model: "claude",
        run_id: null,
      }));
      expect(await screen.findByText("Later.")).toBeInTheDocument();
      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(
        scrollTo.mock.instances.some(
          (node) => node instanceof Element && node.classList.contains("ask-thread"),
        ),
      ).toBe(false);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("keeps the send label while a question is in flight", async () => {
    const user = userEvent.setup();
    let resolveAsk: (value: ReturnType<typeof jsonResponse>) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<ReturnType<typeof jsonResponse>>((resolve) => {
            resolveAsk = resolve;
          }),
      ),
    );
    render(<PortfolioAsk strings={strings} variant="widget" />);
    await user.type(screen.getByRole("textbox", { name: copy.en.askPlaceholder }), "Where?");
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    const send = screen.getByRole("button", { name: copy.en.askSubmit });
    expect(send).toBeDisabled();
    expect(document.querySelector(".ask-busy")).toHaveTextContent(copy.en.askBusy);
    expect(screen.queryByRole("button", { name: copy.en.askBusy })).not.toBeInTheDocument();
    resolveAsk(jsonResponse({
      answer: "Barcelona.",
      citations: [],
      embedding_model: "local/x",
      chat_model: "claude",
      run_id: null,
    }));
    expect(await screen.findByText("Barcelona.")).toBeInTheDocument();
  });

  it("retries a failed question without repeating the user turn", async () => {
    const user = userEvent.setup();
    let asks = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        asks += 1;
        if (asks === 1) {
          return jsonResponse({ error: "request failed" }, { ok: false, status: 500 });
        }
        return jsonResponse({
          answer: "Barcelona.",
          citations: [],
          embedding_model: "local/x",
          chat_model: "claude",
          run_id: null,
        });
      }),
    );
    render(<PortfolioAsk strings={strings} variant="widget" />);
    const question = "Where is the office?";
    await user.type(screen.getByRole("textbox", { name: copy.en.askPlaceholder }), question);
    await user.click(screen.getByRole("button", { name: copy.en.askSubmit }));
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.en.askError);
    expect(screen.getAllByText(question)).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Barcelona.")).toBeInTheDocument();
    expect(screen.getAllByText(question)).toHaveLength(1);
    expect(asks).toBe(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sends a widget question on Enter and keeps Shift+Enter as a newline", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      return jsonResponse({
        answer: "Noted.",
        citations: [],
        embedding_model: "local/x",
        chat_model: "claude",
        run_id: null,
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<PortfolioAsk strings={strings} variant="widget" />);
    const field = screen.getByRole("textbox", { name: copy.en.askPlaceholder });
    expect(field.tagName).toBe("TEXTAREA");
    expect(field).toHaveAttribute("maxlength", "2000");
    await user.type(field, "Line one");
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(field).toHaveValue("Line one\n");
    expect(fetchMock).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Noted.")).toBeInTheDocument();
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.question).toBe("Line one");
  });

  it("announces the latest answer without the earlier turns", async () => {
    const user = userEvent.setup();
    const answers = ["First reply.", "Second reply."];
    let asks = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const answer = answers[asks] ?? "Second reply.";
        asks += 1;
        return jsonResponse({
          answer,
          citations: [],
          embedding_model: "local/x",
          chat_model: "claude",
          run_id: null,
        });
      }),
    );
    render(<PortfolioAsk strings={strings} variant="widget" />);
    await user.click(screen.getByRole("button", { name: copy.en.askSamples[0] }));
    expect(await screen.findByText("First reply.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.en.askSamplesLabel }));
    await user.click(screen.getByRole("button", { name: copy.en.askSamples[1] }));
    expect(await screen.findByText("Second reply.")).toBeInTheDocument();
    const live = document.querySelector("[aria-live='polite']");
    expect(live).toHaveClass("vh");
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveTextContent("Second reply.");
    expect(live).not.toHaveTextContent("First reply.");
    expect(live).not.toHaveTextContent(copy.en.askSamples[0]);
    expect(document.querySelector(".ask-thread")).not.toHaveAttribute("aria-live");
    expect(screen.getByText("First reply.")).toBeInTheDocument();
  });
});
