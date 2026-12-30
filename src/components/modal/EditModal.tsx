"use client";

import { useState } from "react";
import { FaEdit } from "react-icons/fa";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DeleteModal } from "@/components/modal/DeleteModal";
import { useDeleteMcqOption } from "@/hooks/use-forum";
import { ForumMcqOption } from "@/components/dashboard/McqPoll";
import TextInputField from "../fields/TextInputField";

export interface EditQuestionPayload {
  question: string;
  mcq?: { id?: number; option: string; is_correct: boolean }[];
}

interface Props {
  id: number;
  question: string;
  mcqs?: ForumMcqOption[];
  /** Return false to keep the modal open */
  onEditAction: (
    id: number,
    payload: EditQuestionPayload,
  ) => Promise<boolean | void> | void;
  /** Refetch the questions after an option is deleted */
  onOptionDeleted?: () => Promise<void> | void;
}

// key is for React only; id exists only for saved options
type Row = { key: string; id?: number; option: string; is_correct: boolean };

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

export default function EditModal({
  id,
  question,
  mcqs,
  onEditAction,
  onOptionDeleted,
}: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(question);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isMcq = !!mcqs?.length;
  const { mutate: deleteOption, isPending: deleting } = useDeleteMcqOption();

  const removeRow = (key: string) =>
    setRows((prev) => prev.filter((r) => r.key !== key));

  // saved options are deleted on the server straight away
  const handleDeleteOption = (row: Row) => {
    if (row.id === undefined || deleting) return;
    deleteOption(row.id, {
      onSuccess: () => {
        removeRow(row.key);
        onOptionDeleted?.();
      },
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (saving || deleting) return;
    if (next) {
      setText(question);
      setError("");
      setRows(
        (mcqs ?? []).map((m) => ({
          key: String(m.id),
          id: m.id,
          option: m.option,
          is_correct: Number(m.is_correct) === 1,
        })),
      );
    }
    setOpen(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setError("Question is required");

    const payload: EditQuestionPayload = { question: text.trim() };

    if (isMcq) {
      const names = rows.map((r) => r.option.trim().toLowerCase());
      if (names.some((n) => !n)) return setError("Fill in every option.");
      if (new Set(names).size !== names.length)
        return setError("Options must be different.");
      if (!rows.some((r) => r.is_correct))
        return setError("Mark the correct answer.");

      payload.mcq = rows.map(({ id, option, is_correct }) => ({
        ...(id !== undefined && { id }),
        option: option.trim(),
        is_correct,
      }));
    }

    setError("");
    setSaving(true);
    const ok = await onEditAction(id, payload);
    setSaving(false);
    if (ok !== false) setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="bg-transparent hover:bg-transparent shadow-none hover:shadow-none border-none"
          aria-label="Edit question"
        >
          <FaEdit />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isMcq ? "Edit MCQ" : "Edit Question"}</DialogTitle>
          <DialogDescription>
            Update your {isMcq ? "MCQ" : "question"} below.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={submit}>
          <TextInputField
            textarea
            name="edit-question"
            aria-label="Question"
            placeholder="Update your question..."
            value={text}
            disabled={saving}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setText(e.target.value)
            }
          />

          {isMcq && (
            <fieldset disabled={saving || deleting} className="space-y-2">
              <legend className="mb-2 text-sm text-gray-600">
                Edit options and select the correct one.
              </legend>

              {rows.map((row, i) => (
                <div key={row.key} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`edit-correct-${id}`}
                    aria-label={`Mark option ${i + 1} as correct`}
                    checked={row.is_correct}
                    onChange={() =>
                      setRows((prev) =>
                        prev.map((r, j) => ({ ...r, is_correct: j === i })),
                      )
                    }
                    className="h-5 w-5 accent-green-600"
                  />
                  <TextInputField
                    name={`edit-option-${row.key}`}
                    aria-label={`Option ${i + 1}`}
                    placeholder={`Option ${i + 1}`}
                    value={row.option}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setRows((prev) =>
                        prev.map((r, j) =>
                          j === i ? { ...r, option: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  {row.id !== undefined && rows.length > MIN_OPTIONS ? (
                    <DeleteModal
                      title="Delete this option?"
                      description={`"${row.option}" will be permanently deleted, even if you don't save your other changes.`}
                      triggerIcon={<Trash2 className="h-4 w-4" />}
                      confirmLabel="Delete"
                      onConfirm={() => handleDeleteOption(row)}
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove option ${i + 1}`}
                      disabled={rows.length <= MIN_OPTIONS}
                      onClick={() => removeRow(row.key)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              {rows.length < MAX_OPTIONS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRows((prev) => [
                      ...prev,
                      {
                        key: `new-${Date.now()}`,
                        option: "",
                        is_correct: false,
                      },
                    ])
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add option
                </Button>
              )}
            </fieldset>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving || deleting}
              className="primary-btn"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
