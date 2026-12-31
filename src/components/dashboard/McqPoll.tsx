"use client";

import { useState } from "react";
import { Check, ListChecks, Loader2, X } from "lucide-react";

import { useAnswerMcq } from "@/hooks/use-forum";

export interface ForumMcqOption {
  id: number;
  option: string;
  is_correct?: string | number | boolean | null;
  selected_count?: number;
  percentage?: number;
  is_selected?: boolean;
}

interface Props {
  questionId: number;
  mcqs: ForumMcqOption[];
  /** Refetch the questions after answering */
  onAnswered: () => Promise<void> | void;
}

export default function McqPoll({ questionId, mcqs, onAnswered }: Props) {
  const { mutateAsync: answerMcq } = useAnswerMcq();
  const [pending, setPending] = useState<number | null>(null);

  const selected = mcqs.find((o) => o.is_selected);
  const answered = !!selected;
  const gotIt = Number(selected?.is_correct) === 1;
  const total = mcqs.reduce((sum, o) => sum + (o.selected_count ?? 0), 0);

  const vote = async (mcqId: number) => {
    if (answered || pending !== null) return;
    setPending(mcqId);
    try {
      await answerMcq({ question_id: questionId, mcq_id: mcqId });
      await onAnswered();
    } catch {
      // the hook already shows the error
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="my-1 rounded-xl border border-gray-200 bg-gray-50/60 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
          <ListChecks className="h-3.5 w-3.5" />
          MCQ
        </span>
        <span className="text-xs text-gray-500">
          {answered ? "Answer submitted" : "You have only 1 attempt"}
        </span>
      </div>

      <div className="space-y-2">
        {mcqs.map((o, i) => {
          const percent = o.percentage ?? 0;
          const count = o.selected_count ?? 0;
          const isRight = answered && Number(o.is_correct) === 1;
          const isWrong = !!o.is_selected && !isRight;

          const border = isRight
            ? "border-green-600"
            : isWrong
              ? "border-red-500"
              : "border-gray-200 enabled:hover:border-green-600 enabled:hover:shadow-sm";
          const fill = isRight
            ? "bg-green-100"
            : isWrong
              ? "bg-red-100"
              : "bg-gray-100";
          const badge = isRight
            ? "bg-green-600 text-white"
            : isWrong
              ? "bg-red-500 text-white"
              : "bg-gray-100 text-gray-600 group-enabled:group-hover:bg-green-600 group-enabled:group-hover:text-white";

          return (
            <button
              key={o.id}
              type="button"
              onClick={() => vote(o.id)}
              disabled={answered || pending !== null}
              className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-lg border bg-white px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-green-600 ${border}`}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 transition-all duration-500 ${fill}`}
                style={{ width: `${percent}%` }}
              />

              <span
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${badge}`}
              >
                {pending === o.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isRight ? (
                  <Check className="h-4 w-4" aria-label="Correct answer" />
                ) : isWrong ? (
                  <X className="h-4 w-4" aria-label="Your answer, incorrect" />
                ) : (
                  String.fromCharCode(65 + i)
                )}
              </span>

              <span className="relative min-w-0 flex-1 wrap-break-word text-sm font-medium text-gray-800">
                {o.option}
                {o.is_selected && (
                  <span className="block text-xs font-normal text-gray-500">
                    Your answer
                  </span>
                )}
              </span>

              {total > 0 && (
                <span className="relative shrink-0 text-right text-sm font-semibold tabular-nums text-gray-700">
                  {percent}%
                  <span className="block text-xs font-normal text-gray-500">
                    {count} {count === 1 ? "user" : "users"}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-gray-500">
          {total} {total === 1 ? "answer" : "answers"}
        </span>
        {answered && (
          <span
            role="status"
            className={`font-semibold ${gotIt ? "text-green-700" : "text-red-600"}`}
          >
            {gotIt ? "Correct!" : "Not quite"}
          </span>
        )}
      </div>
    </div>
  );
}
