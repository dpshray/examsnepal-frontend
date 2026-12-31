"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import forumService from "@/services/ForumService";
import { toast } from "sonner";
import ReportModal from "@/components/modal/ReportModal";
import { useBlockUser, useDeleteForumReply } from "@/hooks/use-forum";
import { DeleteModal } from "@/components/modal/DeleteModal";
import { UserX } from "lucide-react";

export default function ReplyPage({
  params,
}: {
  params: Promise<{ id: number }>;
}) {
  const { id } = use(params);
  const [answers, setAnswers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedInId, setLoggedInId] = useState<number | null>(null);

  useEffect(() => {
    const storedId = localStorage.getItem("_id");
    if (storedId) {
      setLoggedInId(Number(storedId));
    }
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ reply: string }>();

  const fetchReply = useCallback(async (id: number) => {
    try {
      setLoading(true);
      const res = await forumService.getForumQuestionById(id);
      setAnswers(res?.question?.answers ?? []);
    } catch (err) {
      console.error(err);
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (id) fetchReply(id);
  }, [id, fetchReply]);

  const handleAddReply = async (data: { reply: string }) => {
    try {
      const response = await forumService.addReply({
        question_id: id,
        answer: data.reply.trim(),
      });
      if (response) {
        toast.success(response.message || "Reply submitted successfully");
        reset();
        fetchReply(id);
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to submit reply");
    }
  };

  const { mutate: deleteReply } = useDeleteForumReply();

  const handleDeleteReply = (answerId: number) => {
    deleteReply(answerId, {
      onSuccess: () => fetchReply(id),
    });
  };

  const { mutate: blockUser } = useBlockUser();
  const handleBlockUser = (studentId: number) => {
    blockUser(studentId, {
      onSuccess: () => fetchReply(id),
    });
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(
      d.getDate(),
    ).padStart(2, "0")}`;
  };

  return (
    <section className={" w-full max-w-7xl mx-auto p-2"}>
      {/*form*/}
      <form onSubmit={handleSubmit(handleAddReply)}>
        <div className={"font-poppins flex-col space-y-4 w-full "}>
          <Label htmlFor={"reply"} className={" font-poppins text-lg"}>
            Reply
          </Label>
          <Textarea
            id="reply"
            placeholder="Add your reply here"
            rows={4}
            {...register("reply", {
              validate: (value) => !!value.trim() || "Reply is required",
            })}
            className="focus-visible:ring-0 text-black/90 text-base font-poppins"
          />
          {errors.reply && (
            <p className="text-sm text-red-500">{errors.reply.message}</p>
          )}
          <Button className="primary-btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </form>

      <div className="mt-6 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-4 border rounded-lg bg-gray-100 animate-pulse h-20"
            />
          ))
        ) : answers.length === 0 ? (
          <p className="text-sm text-gray-500">No replies yet.</p>
        ) : (
          answers.map((ans) => {
            const isOwner = loggedInId === ans.student_profile?.id;
            return (
              <div
                key={ans.id}
                className="p-4 border rounded-lg shadow-sm bg-white space-y-1"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-gray-800">
                    {ans.student_profile?.name ?? "Anonymous"}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-gray-500">
                      {formatDate(ans.created_at)}
                    </p>
                    {isOwner ? (
                      <DeleteModal
                        title="Delete Reply?"
                        description="This will permanently remove your reply. This action cannot be undone."
                        onConfirm={() => handleDeleteReply(ans.id)}
                      />
                    ) : (
                      <div className="flex items-center">
                        <ReportModal
                          forumQuestionId={id}
                          forumAnswerId={ans.id}
                        />
                        <DeleteModal
                          title="Block this user?"
                          description={`You won't see replies or questions from ${ans.student_profile?.name ?? "this user"} anymore. You can unblock them later from settings.`}
                          icon={
                            <UserX className="w-5 h-5 text-red-600 dark:text-red-200" />
                          }
                          triggerIcon={<UserX className="w-4 h-4" />}
                          confirmLabel="Block"
                          triggerClassName="text-gray-500 hover:text-red-600"
                          onConfirm={() =>
                            handleBlockUser(ans.student_profile?.id)
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-gray-700 text-sm">{ans.answer}</p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
