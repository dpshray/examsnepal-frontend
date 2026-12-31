"use client";

import { useState } from "react";
import {
  ChevronRight,
  CircleHelp,
  ListChecks,
  Plus,
  Trash2,
} from "lucide-react";

import { QuestionSchema } from "@/schema/authSchema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TextInputField from "../fields/TextInputField";

export interface QuestionPayload {
  question: string;
  mcq?: { option: string; is_correct: boolean }[];
}

interface Props {
  submitting: boolean;
  /** Return true when the post succeeded */
  onSubmit: (payload: QuestionPayload) => Promise<boolean>;
}

type Step = "question" | "mcq";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const CHOICES = [
  {
    step: "question" as const,
    Icon: CircleHelp,
    title: "Ask a question",
    subtitle: "Get help from fellow aspirants.",
  },
  {
    step: "mcq" as const,
    Icon: ListChecks,
    title: "Post an MCQ",
    subtitle: "Challenge others with an exam question.",
  },
];

export default function AskQuestion({ submitting, onSubmit }: Props) {
  const [step, setStep] = useState<Step | null>(null); // null = modal closed
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [correct, setCorrect] = useState<number | null>(null);
  const [error, setError] = useState("");

  const reset = () => {
    setStep(null);
    setQuestion("");
    setOptions(["", ""]);
    setCorrect(null);
    setError("");
  };

  const removeOption = (index: number) => {
    setOptions((prev) => prev.filter((_, i) => i !== index));
    setCorrect((c) =>
      c === null || c === index ? null : c > index ? c - 1 : c,
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      await QuestionSchema.validate({ question });
    } catch (err: any) {
      return setError(`Question: ${err.message}`);
    }

    const payload: QuestionPayload = { question: question.trim() };

    if (step === "mcq") {
      const trimmed = options.map((o) => o.trim());
      if (trimmed.some((o) => !o)) return setError("Fill in every option.");
      if (new Set(trimmed.map((o) => o.toLowerCase())).size !== trimmed.length)
        return setError("Options must be different.");
      if (correct === null) return setError("Mark the correct answer.");

      payload.mcq = trimmed.map((option, i) => ({
        option,
        is_correct: i === correct,
      }));
    }

    if (await onSubmit(payload)) {
      reset();
    }
  };

  return (
    <>
      <div>
        <h3 className="mb-3 text-lg sm:text-xl font-semibold font-poppins text-black">
          Create a post
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {CHOICES.map(({ step: next, Icon, title, subtitle }) => (
            <button
              key={next}
              type="button"
              onClick={() => setStep(next)}
              className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-green-600 hover:shadow-md"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
                <Icon className="h-5 w-5" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-gray-900">
                  {title}
                </span>
                <span className="block text-sm text-gray-500">{subtitle}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-green-600" />
            </button>
          ))}
        </div>
      </div>

      <Dialog
        open={step !== null}
        onOpenChange={(next) => {
          if (!next && !submitting) reset();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {step === "mcq" ? "Post an MCQ" : "Ask a question"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <TextInputField
              textarea
              name="question"
              label="Question"
              required
              autoFocus
              value={question}
              disabled={submitting}
              error={error.startsWith("Question") ? error : undefined}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setQuestion(e.target.value)
              }
              placeholder="Type your question here..."
              className="resize-none"
            />

            {step === "mcq" && (
              <fieldset disabled={submitting} className="space-y-2">
                <legend className="mb-2 text-sm text-gray-600">
                  Add options and select the correct one.
                </legend>

                {options.map((value, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct"
                      aria-label={`Mark option ${i + 1} as correct`}
                      checked={correct === i}
                      onChange={() => setCorrect(i)}
                      className="h-5 w-5 accent-green-600"
                    />
                    <TextInputField
                      name={`option-${i}`}
                      aria-label={`Option ${i + 1}`}
                      value={value}
                      placeholder={`Option ${i + 1}`}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setOptions((prev) =>
                          prev.map((o, j) => (j === i ? e.target.value : o)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove option ${i + 1}`}
                      disabled={options.length <= MIN_OPTIONS}
                      onClick={() => removeOption(i)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}

                {options.length < MAX_OPTIONS && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOptions((prev) => [...prev, ""])}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add option
                  </Button>
                )}
              </fieldset>
            )}

            {error && !error.startsWith("Question") && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={submitting}
                onClick={reset}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                {submitting ? "Posting..." : "Post"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
