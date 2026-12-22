"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import KerfView from "@/components/kerf/KerfView";
import SaveBar, { type SaveState } from "@/components/kerf/SaveBar";
import CopyButton from "@/components/site/CopyButton";
import { ACCENT, ACCENT_DIM, BG_2, BODY, INK, MUTED } from "@/components/kerf/shared";
import { saveToArchive } from "@/lib/archive";
import { kerfToMarkdown } from "@/lib/export";
import {
  EXAMPLE_ANSWERS,
  GUIDED_QUESTIONS,
  buildGuidedKerf,
  checkAnswers,
  tidyList,
  type GuidedField,
  type GuidedProblem,
  type GuidedQuestion,
} from "@/lib/guided";
import type { Kerf } from "@/lib/schema";

/** What the form holds: lists are text with one item per line, except the places. */
type Draft = Record<Exclude<GuidedField, "platforms">, string> & { platforms: string[] };

const EMPTY: Draft = {
  name: "", what: "", audience: "", problem: "", rivals: "", rivals_pattern: "", difference: "",
  proof: "", hardest_rival: "", hardest_because: "", platforms: [], why_now: "", heard: "",
};

const STEPS: { title: string; fields: GuidedField[] }[] = [
  { title: "What you've got", fields: ["name", "what"] },
  { title: "Who it's for", fields: ["audience", "problem"] },
  { title: "What they use now", fields: ["rivals", "rivals_pattern"] },
  { title: "What's different", fields: ["difference", "proof"] },
  { title: "The hard question", fields: ["hardest_rival", "hardest_because"] },
  { title: "Last bits", fields: ["platforms", "why_now", "heard"] },
];

const STORAGE_KEY = "kerfbox.guided";
const question = (f: GuidedField) => GUIDED_QUESTIONS.find((q) => q.field === f) as GuidedQuestion;
const asText = (v: string | string[]) => (Array.isArray(v) ? v.join("\n") : v);

const EXAMPLE_DRAFT: Draft = {
  ...EXAMPLE_ANSWERS,
  rivals: EXAMPLE_ANSWERS.rivals.join("\n"),
  proof: EXAMPLE_ANSWERS.proof.join("\n"),
};

function loadDraft(): Draft | null {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const saved = raw as Record<string, unknown>;
    const draft = { ...EMPTY };
    for (const { field } of GUIDED_QUESTIONS) {
      if (field === "platforms") {
        if (Array.isArray(saved.platforms)) draft.platforms = saved.platforms.filter((p) => typeof p === "string");
      } else {
        const value = saved[field];
        if (typeof value === "string") draft[field] = value;
      }
    }
    return draft;
  } catch {
    return null;
  }
}

/**
 * Guided mode: a few questions, one small screen at a time, and a strategy
 * at the end. Runs entirely in the browser. Nothing is sent anywhere, and
 * half-finished answers wait in this browser's storage.
 */
export default function GuidedFlow() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [step, setStep] = useState(0);
  const [problems, setProblems] = useState<GuidedProblem[]>([]);
  const [refused, setRefused] = useState(false);
  const [kerf, setKerf] = useState<Kerf | null>(null);
  const [audience, setAudience] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const loaded = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = loadDraft();
    if (saved) setDraft(saved);
    loaded.current = true;
  }, []);

  const update = (next: Draft) => {
    setDraft(next);
    if (!loaded.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode or a full disk: the form still works, it just won't be remembered.
    }
  };

  /** Move to a screen and put the reader (and a screen reader) at its top. */
  const show = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "start" });
    });
  };
  const complain = (found: GuidedProblem[], isRefusal: boolean) => {
    setProblems(found);
    setRefused(isRefusal);
    requestAnimationFrame(() => alertRef.current?.scrollIntoView({ block: "center" }));
  };

  const next = () => {
    const here = checkAnswers(draft, STEPS[step].fields);
    if (here.problems.length > 0) return complain(here.problems, here.refused);
    setProblems([]);
    if (step < STEPS.length - 1) return show(step + 1);
    const result = buildGuidedKerf(draft);
    if (!result.ok) {
      // Something earlier needs another look: go to the first screen that does.
      const target = STEPS.findIndex((s) => result.problems.some((p) => s.fields.includes(p.field)));
      show(Math.max(0, target));
      return complain(result.problems, result.refused);
    }
    setAudience(result.answers.audience);
    setSaveState("idle");
    setKerf(result.kerf);
    window.scrollTo({ top: 0 });
  };

  if (kerf) {
    const meta = { audience, guided: true };
    const name = draft.name.trim();
    return (
      <div>
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <CopyButton text={kerfToMarkdown(kerf, meta)} label="Copy the whole plan" solid />
          <button
            type="button"
            onClick={() => {
              setKerf(null);
              show(0);
            }}
            className="px-5 py-3 text-base"
            style={{ border: `1px solid ${ACCENT_DIM}`, color: INK }}
          >
            Change my answers
          </button>
          <p className="text-sm basis-full" style={{ color: BODY }}>
            Take it with you. Paste it into your notes, or into any AI chat as the starting point for the next job.
          </p>
        </div>
        <KerfView kerf={kerf} meta={meta} templateOnly />
        <SaveBar
          state={saveState}
          kerf={kerf}
          meta={meta}
          onSave={() => setSaveState(saveToArchive({ ...meta, kerf }) ? "saved" : "error")}
        />
        <section className="mt-12">
          <h2 className="serif text-2xl md:text-3xl mb-4" style={{ fontWeight: 500 }}>What to do next</h2>
          <ul className="space-y-3 text-base" style={{ color: BODY }}>
            {[
              ["stress-test", "Attack my plan", `Paste ${name ? `${name}'s` : "your"} plan in and get the hard questions first.`],
              ["homepage-top", "Fix the top of your page", "Put your new line where people see it."],
              ["first-ten-messages", "Write to your first ten people", "Personal messages, not a mass email."],
            ].map(([slug, title, why]) => (
              <li key={slug}>
                <Link href={`/prompts/${slug}`} className="underline underline-offset-4" style={{ color: INK, textDecorationColor: ACCENT }}>
                  {title}
                </Link>
                . {why}
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  const current = STEPS[step];
  const started = Object.values(draft).some((v) => v.length > 0);
  return (
    <div>
      <div className="p-5 md:p-8" style={{ background: BG_2, border: `1px solid ${ACCENT_DIM}` }}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-8">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="serif text-2xl md:text-3xl outline-none scroll-mt-6"
            style={{ fontWeight: 500 }}
          >
            {current.title}
          </h2>
          <p className="text-sm" style={{ color: MUTED }}>
            Step {step + 1} of {STEPS.length}
          </p>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          <div className="space-y-9">
            {current.fields.map((field) => (
              <Field
                key={field}
                q={question(field)}
                draft={draft}
                problem={problems.find((p) => p.field === field)}
                onChange={(value) => {
                  setProblems((all) => all.filter((p) => p.field !== field));
                  update({ ...draft, [field]: value });
                }}
              />
            ))}
          </div>

          {problems.length > 0 && (
            <div
              ref={alertRef}
              role="alert"
              className="mt-8 p-4 text-base space-y-2"
              style={{ border: `1px solid ${ACCENT}`, color: INK }}
            >
              <p style={{ fontWeight: 600 }}>
                {refused ? "Not strong enough yet, and that's useful to know now." : "Almost. Have another look at this step."}
              </p>
              {refused && (
                <p style={{ color: BODY }}>
                  A competitor could copy this and lose nothing. Sharpen the answer above, or use the prompt next to it to
                  think it through.
                </p>
              )}
            </div>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button type="submit" className="px-6 py-3 text-base" style={{ background: ACCENT, color: "#000", fontWeight: 600 }}>
              {step === STEPS.length - 1 ? "Make my plan" : "Next"}
            </button>
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  setProblems([]);
                  show(step - 1);
                }}
                className="px-5 py-3 text-base"
                style={{ border: `1px solid ${ACCENT_DIM}`, color: INK }}
              >
                Back
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm" style={{ color: MUTED }}>
        <span>Your answers stay in this browser.</span>
        {!started && (
          <button type="button" className="underline underline-offset-4" onClick={() => update(EXAMPLE_DRAFT)}>
            Fill in an example
          </button>
        )}
        {started && (
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => {
              if (!window.confirm("Clear all your answers?")) return;
              setProblems([]);
              update(EMPTY);
              show(0);
            }}
          >
            Clear and start again
          </button>
        )}
      </div>
    </div>
  );
}

function Field({
  q,
  draft,
  problem,
  onChange,
}: {
  q: GuidedQuestion;
  draft: Draft;
  problem?: GuidedProblem;
  onChange: (value: string | string[]) => void;
}) {
  const id = `guided-${q.field}`;
  const rival = draft.hardest_rival || "They";
  const starts = q.starts?.replace("{name}", draft.name.trim() || "It").replace("{rival}", rival);
  const label = (
    <>
      {q.question}
      {!q.required && <span style={{ color: MUTED, fontWeight: 400 }}> (optional)</span>}
    </>
  );
  const help = (
    <p id={`${id}-hint`} className="text-sm md:text-base mt-1" style={{ color: BODY }}>
      {q.hint}
    </p>
  );
  const trouble = problem && (
    <p id={`${id}-problem`} className="mt-2 text-sm md:text-base" style={{ color: "#ff6b81" }}>
      {problem.message}{" "}
      {problem.prompt && (
        <Link href={`/prompts/${problem.prompt}`} target="_blank" className="underline underline-offset-4">
          This prompt can help
        </Link>
      )}
    </p>
  );
  const described = `${id}-hint${problem ? ` ${id}-problem` : ""}`;

  // A set of choices: which rival, or which places.
  if (q.type === "choice" || q.options) {
    const many = q.field === "platforms";
    const options = many ? [...(q.options ?? [])] : tidyList(draft.rivals);
    const picked = many ? draft.platforms : [draft.hardest_rival];
    const full = many && picked.length >= (q.max_items ?? Infinity);
    return (
      <fieldset aria-describedby={described}>
        <legend className="text-lg" style={{ fontWeight: 600, color: INK }}>{label}</legend>
        {help}
        {options.length === 0 ? (
          <p className="mt-3 text-base" style={{ color: BODY }}>Go back to step 3 and list what people use now.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {options.map((o) => {
              const on = picked.includes(o);
              return (
                <label
                  key={o}
                  className="guided-choice px-4 py-2.5 text-base cursor-pointer"
                  style={{
                    border: `1px solid ${on ? ACCENT : ACCENT_DIM}`,
                    background: on ? "rgba(255,23,68,0.14)" : "transparent",
                    color: INK,
                    opacity: full && !on ? 0.5 : 1,
                  }}
                >
                  <input
                    type={many ? "checkbox" : "radio"}
                    name={id}
                    checked={on}
                    disabled={full && !on}
                    onChange={() =>
                      onChange(many ? (on ? picked.filter((p) => p !== o) : [...picked, o]) : o)
                    }
                    className="sr-only"
                  />
                  {on && <span aria-hidden>✓ </span>}
                  {o}
                </label>
              );
            })}
          </div>
        )}
        {trouble}
      </fieldset>
    );
  }

  const value = draft[q.field as Exclude<GuidedField, "platforms">];
  const isList = q.type === "list";
  // Anything longer than a few words wraps, so a phone shows the whole answer.
  const tall = isList || q.max >= 100;
  const shared = {
    id,
    value,
    "aria-describedby": described,
    "aria-invalid": problem ? true : undefined,
    placeholder: `e.g. ${asText(q.example)}`,
    autoCapitalize: q.starts ? "none" : undefined,
    className: "input-field w-full py-2 text-base md:text-lg",
  };
  return (
    <div>
      <label htmlFor={id} className="text-lg block" style={{ fontWeight: 600, color: INK }}>{label}</label>
      {help}
      {starts && (
        <p className="mt-3 text-base" style={{ color: INK }} aria-hidden>
          {starts}…
        </p>
      )}
      {tall ? (
        <textarea
          {...shared}
          rows={isList ? 4 : q.max > 200 ? 5 : 2}
          onKeyDown={(e) => {
            // These answers are one sentence, so Enter moves on as it would in a one-line box.
            if (!isList && e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input {...shared} type="text" autoComplete="off" maxLength={q.max + 40} onChange={(e) => onChange(e.target.value)} />
      )}
      {trouble}
    </div>
  );
}
