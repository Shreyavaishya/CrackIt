"use client";

import { clearCheckpointForDeletedRecord } from "@/lib/interview-checkpoint.client";
import { clearPendingFeedback } from "@/lib/feedback-recovery.client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
  deleteInterview,
  deleteInterviewAttempt,
  deletePendingInterviewAttempt,
} from "@/lib/actions/delete.action";

type DeleteInterviewButtonProps = {
  id: string;
  role: string;
} & (
  | {
      mode: "interview" | "attempt";
      interviewId?: never;
      attemptId?: never;
    }
  | {
      mode: "pending";
      interviewId: string;
      attemptId: string;
    }
);

export default function DeleteInterviewButton({
  id,
  role,
  mode,
  interviewId,
  attemptId,
}: DeleteInterviewButtonProps) {
  const router = useRouter();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const deletingRef = useRef(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const isInterview = mode === "interview";
  const isPending = mode === "pending";

  const label = isInterview
    ? "Delete interview"
    : isPending
      ? "Delete saved attempt"
      : "Delete attempt";

  function openDialog() {
    setError("");
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (deletingRef.current) return;

    dialogRef.current?.close();
    setError("");
  }

  async function handleDelete() {
    if (deletingRef.current) return;

    deletingRef.current = true;
    setIsDeleting(true);
    setError("");

    try {
      const result = mode === "pending"
        ? await deletePendingInterviewAttempt(
            interviewId,
            attemptId
          )
        : isInterview
          ? await deleteInterview(id)
          : await deleteInterviewAttempt(id);

      if (!result.success) {
        setError(result.error);
        return;
      }

      clearCheckpointForDeletedRecord(id, isInterview);

      if (mode === "pending") {
        const suffix = `_${attemptId}`;

        if (id.endsWith(suffix)) {
          const userId = id.slice(
            0,
            -suffix.length
          );

          if (userId) {
            clearPendingFeedback(
              userId,
              interviewId,
              attemptId
            );
          }
        }
      }

      dialogRef.current?.close();

      toast.success(
        isInterview
          ? "Interview deleted."
          : "Interview attempt deleted."
      );

      router.refresh();
    } catch {
      setError(
        "Unable to delete this record. Please try again."
      );
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={openDialog}
        aria-label={`${label}: ${role}`}
        title={label}
        className="shrink-0 text-muted-foreground hover:border-red-200 hover:bg-red-50 hover:text-red-700"
      >
        <Trash2
          className="size-4"
          aria-hidden="true"
        />
      </Button>

      <dialog
        ref={dialogRef}
        aria-label={label}
        aria-busy={isDeleting}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        className="delete-confirmation-dialog"
      >
        <div className="p-6 sm:p-7">
          <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <Trash2
              className="size-5"
              aria-hidden="true"
            />
          </div>

          <h2 className="mt-5 text-xl font-semibold tracking-tight">
            {label}?
          </h2>

          <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">
            {isInterview
              ? `This will permanently delete your ${role} interview, including all associated transcripts and feedback reports.`
              : isPending
                ? `This will permanently delete the saved answers for this ${role} attempt. You will no longer be able to recover its feedback. Your interview configuration and other attempts will be preserved.`
                : `This will permanently delete this ${role} attempt, including its transcript and feedback report. Your interview configuration and other attempts will be preserved.`}
          </p>

          <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />

            <p>This action cannot be undone.</p>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={closeDialog}
              autoFocus
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
              className="gap-2"
            >
              {isDeleting && (
                <Loader2
                  className="size-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              )}

              {isDeleting ? "Deleting..." : label}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
