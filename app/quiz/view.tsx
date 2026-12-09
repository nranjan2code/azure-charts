"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Gamepad2, RotateCcw, Trophy, X } from "lucide-react";
import { Badge, Card } from "@/components/ui";

type MiniRegion = { name: string; geography: string };
type MiniService = { name: string; family: string; regionCount: number };
type Props = { regions: MiniRegion[]; services: MiniService[]; productCounts: [string, number][] };

type Question = { tag: string; prompt: string; options: string[]; answer: number; explain: string };

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function optionSet(correct: string, pool: string[], rng: () => number, n = 4) {
  const distractors = shuffle([...new Set(pool.filter((x) => x !== correct))], rng).slice(0, n - 1);
  const options = shuffle([correct, ...distractors], rng);
  return { options, answer: options.indexOf(correct) };
}

function buildQuestions({ regions, services, productCounts }: Props, seed: number): Question[] {
  if (!regions.length || !services.length) return [];
  const rng = mulberry32(seed);
  const pool: Question[] = [];
  const geos = [...new Set(regions.map((r) => r.geography))].filter((g) => regions.filter((r) => r.geography === g).length >= 1);

  for (const geo of geos) {
    const inGeo = regions.filter((r) => r.geography === geo);
    if (!inGeo.length) continue;
    const correct = inGeo[0].name;
    const { options, answer } = optionSet(correct, regions.map((r) => r.name), rng);
    pool.push({ tag: "Geo", prompt: `Which of these Azure regions is in ${geo}?`, options, answer, explain: `${correct} is in ${geo}.` });
  }

  const families = [...new Set(services.map((s) => s.family))];
  for (const svc of services.slice(0, 60)) {
    const { options, answer } = optionSet(svc.family, families, rng);
    pool.push({ tag: "Service", prompt: `Which service family does ${svc.name} belong to?`, options, answer, explain: `${svc.name} is in the ${svc.family} family.` });
  }

  const fakes = ["Atlantis Central", "West Hyrule", "Pacifica East", "North Narnia", "Mordor South"];
  for (let i = 0; i < 6; i++) {
    const pick = regions[Math.floor(rng() * regions.length)];
    if (!pick) continue;
    const correct = pick.name;
    const { options, answer } = optionSet(correct, [...regions.map((r) => r.name), ...fakes], rng);
    pool.push({ tag: "Region", prompt: "Which of these is a real Azure region?", options, answer, explain: `${correct} is a real Azure region - the others were invented.` });
  }

  for (const [product, count] of productCounts.slice(0, 12)) {
    const candidates = [...new Set([count + 1, Math.max(1, count - 1), count + 3, Math.max(1, count - 2)])].map(String);
    const correct = String(count);
    const options = shuffle([correct, ...candidates.slice(0, 3)], rng);
    pool.push({ tag: "Updates", prompt: `How many Azure updates in this feed mention ${product}?`, options, answer: options.indexOf(correct), explain: `${product} appears in ${count} updates in the current feed window.` });
  }

  const sorted = [...services].sort((a, b) => b.regionCount - a.regionCount);
  for (let i = 0; i < 8 && i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[sorted.length - 1 - i];
    if (Math.abs(a.regionCount - b.regionCount) < 8) continue;
    const options = shuffle([a.name, b.name], rng);
    pool.push({
      tag: "Reach",
      prompt: "Which service is priced in more Azure regions?",
      options,
      answer: options.indexOf(a.name),
      explain: `${a.name} is priced in ${a.regionCount} regions vs ${b.regionCount} for ${b.name} in the current snapshot.`,
    });
  }

  const seen = new Set<string>();
  return shuffle(pool, rng).filter((q) => (seen.has(q.prompt) ? false : (seen.add(q.prompt), true))).slice(0, 8);
}

export function QuizView(props: Props) {
  const [seed, setSeed] = useState(7);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const questions = useMemo(() => buildQuestions(props, seed), [props, seed]);
  const q = questions[idx];
  const done = idx >= questions.length;

  if (!questions.length) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <div className="text-sm font-medium text-ink">The quiz needs data.</div>
        <p className="mt-1 text-xs text-muted">Run <code className="num">npm run refresh</code> to populate the snapshots, then reload.</p>
      </Card>
    );
  }

  function choose(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  }
  function next() {
    setPicked(null);
    setIdx((i) => i + 1);
  }
  function restart() {
    setSeed((s) => s + 1);
    setIdx(0); setPicked(null); setScore(0);
  }

  if (done) {
    const verdict = score >= 7 ? "Cloud native." : score >= 5 ? "Strong instincts." : score >= 3 ? "Warming up." : "Fresh off the plane.";
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent"><Trophy className="h-7 w-7" /></div>
        <h2 className="mt-4 text-2xl font-bold text-ink">{score} / {questions.length}</h2>
        <p className="mt-1 text-sm font-medium text-accent">{verdict}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">Every question is generated from the live snapshots - regions, services and the update feed. Reshuffle for a new set.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={restart} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"><RotateCcw className="h-4 w-4" /> Play again</button>
          <Link href="/updates" className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm text-ink">Browse signals <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-2xl p-5 sm:p-7">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
          <Gamepad2 className="h-3.5 w-3.5 text-accent" /> Question {idx + 1} / {questions.length}
        </div>
        <div className="flex items-center gap-1">
          {questions.map((_, i) => (
            <span key={i} className={`h-1.5 w-4 rounded-full ${i < idx ? "bg-accent" : i === idx ? "bg-accent/50" : "bg-surface-3"}`} />
          ))}
        </div>
        <Badge>{score} pts</Badge>
      </div>

      <div className="mt-5">
        <Badge tone="accent">{q.tag}</Badge>
        <h2 className="mt-2 text-lg font-semibold leading-snug text-ink">{q.prompt}</h2>
      </div>

      <div className={`mt-4 grid gap-2 ${q.options.length > 2 ? "sm:grid-cols-2" : ""}`}>
        {q.options.map((opt, i) => {
          const isCorrect = i === q.answer;
          const isPicked = i === picked;
          const state = picked === null ? "idle" : isCorrect ? "correct" : isPicked ? "wrong" : "dim";
          return (
            <button
              key={opt}
              onClick={() => choose(i)}
              disabled={picked !== null}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] transition ${
                state === "idle" ? "border-line bg-surface text-ink hover:border-accent/50 hover:bg-surface-2"
                : state === "correct" ? "border-good/50 bg-good/10 text-good"
                : state === "wrong" ? "border-bad/50 bg-bad/10 text-bad"
                : "border-line bg-surface text-faint opacity-60"
              }`}
            >
              <span className="truncate">{opt}</span>
              {state === "correct" && <Check className="h-4 w-4 shrink-0" />}
              {state === "wrong" && <X className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/50 p-3">
          <p className="text-[11px] leading-relaxed text-muted"><b className={picked === q.answer ? "text-good" : "text-bad"}>{picked === q.answer ? "Correct." : "Not quite."}</b> {q.explain}</p>
          <button onClick={next} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink">{idx === questions.length - 1 ? "See results" : "Next"} <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </Card>
  );
}
