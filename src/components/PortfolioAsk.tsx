"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, UIEvent } from "react";
import Link from "next/link";

import { AskAnswer } from "@/components/AskAnswer";
import type { Locale } from "@/lib/locale";
import { REFUSAL } from "@/lib/rag/constants";
import { repairUtf8Mojibake } from "@/lib/rag/mojibake";
import { CV_SOURCE_PATH } from "@/lib/rag/lexical";
import { sourceHref } from "@/lib/rag/sourceHref";
import { readUtf8Json } from "@/lib/utf8Json";

export type AskCitation = {
  source_path: string;
  chunk_index: number;
  distance: number;
};

export type AskResponse = {
  answer: string;
  citations: AskCitation[];
  embedding_model: string;
  chat_model: string;
  run_id: string | null;
};

export type PortfolioAskStrings = {
  title: string;
  lede: string;
  placeholder: string;
  submit: string;
  busy: string;
  empty: string;
  error: string;
  retry: string;
  unavailable: string;
  /** Shown in place of the API's fixed English abstain sentence. */
  abstain: string;
  /** Links under the abstain sentence, so a dead end still leads somewhere. */
  abstainContact: string;
  abstainCv: string;
  citations: string;
  samplesLabel: string;
  samples: readonly string[];
  sourcesLabel: string;
  sourcesEmpty: string;
  sourcesUnavailable: string;
};

export type PortfolioAskProps = {
  strings: PortfolioAskStrings;
  /** Compact floating-chat layout hides the sources rail. */
  variant?: "page" | "widget";
  locale?: Locale;
  /** Close the floating panel when a source is opened. The thread stays mounted. */
  onSourceNavigate?: () => void;
};

type Message = {
  role: "user" | "assistant";
  text: string;
  meta?: AskResponse;
  abstained?: boolean;
};

type AskSource = "composer" | "sample" | "retry";

const STICK_THRESHOLD_PX = 64;
const COMPOSER_MAX_PX = 104;
/** Matches the Ask route default (`MAX_QUESTION_CHARS`). */
const QUESTION_MAX_CHARS = 2000;
/** Sent with a follow-up so "it" has a subject. The route applies the same caps. */
const PREVIOUS_QUESTIONS = 2;
const PREVIOUS_CHARS = 300;

function prefersCoarsePointer() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function resizeComposer(field: HTMLTextAreaElement) {
  field.style.height = "auto";
  const next = field.scrollHeight;
  if (next > 0) field.style.height = `${Math.min(next, COMPOSER_MAX_PX)}px`;
  else field.style.removeProperty("height");
}

type SourcesResponse = {
  files: string[];
  embedding_model: string;
  error?: string;
};

async function readJson<T>(response: Response): Promise<T> {
  try {
    // arrayBuffer + UTF-8 avoids locale Latin-2/CP125x text decoding that
    // turns accented Ask answers into digraphs like "estĂĄ".
    return (await readUtf8Json(response)) as T;
  } catch {
    // Machine English belongs in the API contract, not the Ask alert.
    throw new Error("non-json");
  }
}

export function PortfolioAsk({
  strings,
  variant = "page",
  locale = "en",
  onSourceNavigate,
}: PortfolioAskProps) {
  const formId = useId();
  const isWidget = variant === "widget";
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryQuestion, setRetryQuestion] = useState<string | null>(null);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [sourcesNote, setSourcesNote] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const stickToBottom = useRef(true);
  const restoreFocus = useRef(false);
  const samplePrompts = isWidget ? strings.samples.slice(0, 3) : strings.samples;
  const samplesVisible = !isWidget || messages.length === 0 || samplesOpen;
  const latestAssistant =
    [...messages].reverse().find((message) => message.role === "assistant")?.text ?? "";

  useEffect(() => {
    const anchor = bottomRef.current;
    if (!anchor) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    // The widget thread is its own scroller. scrollIntoView would also move the
    // portfolio underneath the fixed panel.
    if (isWidget) {
      if (!stickToBottom.current) return;
      const thread = anchor.closest(".ask-thread");
      if (thread instanceof HTMLElement && typeof thread.scrollTo === "function") {
        thread.scrollTo({ top: thread.scrollHeight, behavior });
      }
      return;
    }
    if (typeof anchor.scrollIntoView === "function") {
      anchor.scrollIntoView({ block: "nearest", behavior });
    }
  }, [messages, busy, isWidget]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!isWidget || !field || field.value) return;
    resizeComposer(field);
  }, [isWidget, question, strings.placeholder]);

  useEffect(() => {
    if (busy || !restoreFocus.current) return;
    restoreFocus.current = false;
    const field = fieldRef.current;
    if (!field || field.disabled) return;
    const active = document.activeElement;
    const leftTheComposer =
      active instanceof HTMLElement &&
      active !== document.body &&
      active !== field &&
      field.form instanceof HTMLFormElement &&
      !field.form.contains(active);
    if (leftTheComposer) return;
    field.focus({ preventScroll: true });
  }, [busy]);

  useEffect(() => {
    if (isWidget) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/rag-sources");
        const payload = await readJson<SourcesResponse>(response);
        if (cancelled) return;
        if (!response.ok) {
          setFiles([]);
          setSourcesNote(
            response.status === 503
              ? strings.unavailable
              : strings.sourcesUnavailable,
          );
          return;
        }
        const listed = payload.files || [];
        setFiles(listed);
        setSourcesNote(listed.length === 0 ? strings.sourcesEmpty : null);
      } catch {
        if (!cancelled) {
          setFiles([]);
          setSourcesNote(strings.sourcesUnavailable);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isWidget, strings.sourcesEmpty, strings.sourcesUnavailable, strings.unavailable]);

  function onThreadScroll(event: UIEvent<HTMLElement>) {
    const el = event.currentTarget;
    stickToBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD_PX;
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void ask(question, "composer");
  }

  async function ask(raw: string, source: AskSource = "sample") {
    const next = raw.trim();
    if (!next || busy) return;
    stickToBottom.current = true;
    if (isWidget) setSamplesOpen(false);
    // A coarse pointer has a soft keyboard. Leave it dismissed until the next tap.
    // A fine pointer gets the caret back so the next question can be typed.
    const coarse = isWidget && prefersCoarsePointer();
    if (coarse) fieldRef.current?.blur();
    restoreFocus.current = isWidget && !coarse && source !== "sample";
    setQuestion("");
    setError(null);
    setRetryQuestion(null);
    if (fieldRef.current) fieldRef.current.style.removeProperty("height");
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (source === "retry" && last?.role === "user" && last.text === next) return prev;
      return [...prev, { role: "user", text: next }];
    });
    const asked = messages.filter((message) => message.role === "user").map(({ text }) => text);
    if (source === "retry" && asked.at(-1) === next) asked.pop();
    const previous = asked.slice(-PREVIOUS_QUESTIONS).map((text) => text.slice(0, PREVIOUS_CHARS));
    setBusy(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ question: next, locale, ...(previous.length > 0 ? { previous } : {}) }),
      });
      const payload = await readJson<AskResponse & { error?: unknown }>(response);
      if (!response.ok) {
        // Keep API machine English (`request failed`, `rate limit exceeded`, …)
        // out of the alert — 503 already has a localized unavailable string.
        setRetryQuestion(next);
        setError(response.status === 503 ? strings.unavailable : strings.error);
        return;
      }
      if (typeof payload.answer !== "string") throw new Error("no answer");
      const abstained = payload.answer === REFUSAL;
      const answer = abstained ? strings.abstain : repairUtf8Mojibake(payload.answer);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: answer, meta: { ...payload, answer }, abstained },
      ]);
    } catch {
      setRetryQuestion(next);
      setError(strings.error);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(question, "composer");
  }

  return (
    <div className={`ask-shell${isWidget ? " ask-shell-widget" : ""}`}>
      {!isWidget ? (
        <header className="ask-intro">
          <h1>{strings.title}</h1>
          <p className="ask-lede">{strings.lede}</p>
        </header>
      ) : null}

      {isWidget && messages.length > 0 ? (
        <button
          type="button"
          className="ask-samples-toggle"
          aria-expanded={samplesOpen}
          onClick={() => setSamplesOpen((open) => !open)}
        >
          {strings.samplesLabel}
        </button>
      ) : null}
      {samplesVisible ? (
        <section className="ask-samples" aria-label={strings.samplesLabel}>
          {!isWidget ? (
            <p className="ask-samples-label">{strings.samplesLabel}</p>
          ) : null}
          <ul>
            {samplePrompts.map((sample) => (
              <li key={sample}>
                <button
                  type="button"
                  className="ask-sample"
                  disabled={busy}
                  onClick={() => void ask(sample)}
                >
                  {sample}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="vh" aria-live="polite" aria-atomic="true">
        {busy ? strings.busy : latestAssistant}
      </p>
      <section className="ask-thread" onScroll={isWidget ? onThreadScroll : undefined}>
        {messages.length === 0 && !busy ? (
          <p className="ask-empty">{strings.empty}</p>
        ) : null}
        {messages.map((message, index) => (
          <article
            key={`${message.role}-${index}`}
            className={`ask-turn ask-turn-${message.role}`}
          >
            {message.role === "assistant" ? (
              <AskAnswer text={message.text} locale={locale} onSourceNavigate={onSourceNavigate} />
            ) : (
              <p>{message.text}</p>
            )}
            {message.abstained ? (
              <p className="ask-next">
                <Link href={sourceHref("contact.md", locale)} onClick={onSourceNavigate}>
                  {strings.abstainContact}
                </Link>
                <Link href={sourceHref(CV_SOURCE_PATH, locale)} onClick={onSourceNavigate}>
                  {strings.abstainCv}
                </Link>
              </p>
            ) : null}
            {message.meta && message.meta.citations.length > 0 ? (
              <div className="ask-citations">
                <p className="ask-citations-label">{strings.citations}</p>
                <ul>
                  {message.meta.citations.map((citation) => (
                    <li key={`${citation.source_path}-${citation.chunk_index}`}>
                      <Link
                        className="ask-cite"
                        href={sourceHref(citation.source_path, locale)}
                        onClick={onSourceNavigate}
                      >
                        {citation.source_path}
                      </Link>
                      <span className="ask-distance">
                        d={citation.distance.toFixed(3)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ))}
        {busy ? <p className="ask-busy">{strings.busy}</p> : null}
        {error ? (
          <div className="ask-failure">
            <p className="ask-error" role="alert">
              {error}
            </p>
            {retryQuestion ? (
              <button
                type="button"
                className="ask-retry"
                disabled={busy}
                onClick={() => void ask(retryQuestion, "retry")}
              >
                {strings.retry}
              </button>
            ) : null}
          </div>
        ) : null}
        <div ref={bottomRef} />
      </section>

      <form className="ask-composer" id={formId} aria-busy={busy} onSubmit={onSubmit}>
        <label className="vh" htmlFor={`${formId}-input`}>
          {strings.placeholder}
        </label>
        <textarea
          ref={fieldRef}
          id={`${formId}-input`}
          name="question"
          rows={isWidget ? 1 : 3}
          maxLength={QUESTION_MAX_CHARS}
          autoComplete="off"
          enterKeyHint="send"
          value={question}
          disabled={busy}
          placeholder={strings.placeholder}
          onChange={(event) => {
            setQuestion(event.target.value);
            if (isWidget) resizeComposer(event.currentTarget);
          }}
          onKeyDown={onComposerKeyDown}
        />
        <button type="submit" className="ask-submit" disabled={busy || !question.trim()}>
          {strings.submit}
        </button>
      </form>

      {/* Collapsed by default so chat stays primary; reopen via the summary. */}
      {!isWidget ? (
        <details className="ask-sources">
          <summary>
            <span className="ask-sources-label">{strings.sourcesLabel}</span>
            {files.length > 0 ? (
              <span className="ask-sources-count" aria-hidden="true">
                {files.length}
              </span>
            ) : null}
          </summary>
          {sourcesNote ? <p className="ask-sources-note">{sourcesNote}</p> : null}
          {files.length > 0 ? (
            <ul>
              {files.map((file) => (
                <li key={file}>
                  <code>{file}</code>
                </li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}
    </div>
  );
}
