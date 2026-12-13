"use client";

import { clearAllInterviewCheckpoints } from "@/lib/interview-checkpoint.client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { deleteAllInterviews } from "@/lib/actions/delete.action";

const CONFIRMATION = "DELETE HISTORY";

export default function DeleteHistoryButton() {
  const router = useRouter();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(false);

  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function openDialog() {
    setConfirmation("");
    setError("");
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (pendingRef.current) return;
    dialogRef.current?.close();
  }

  async function handleDelete() {
    if (
      pendingRef.current ||
      confirmation !== CONFIRMATION
    ) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError("");

    try {
      const result = await deleteAllInterviews(confirmation);

      if (!result.success) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
      setConfirmation("");

      clearAllInterviewCheckpoints();

      toast.success("Interview history deleted.");

      router.refresh();
    } catch {
      setError(
        "Unable to delete interview history. Please try again."
      );
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={openDialog}
        className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Delete history
      </Button>

      <dialog
        ref={dialogRef}
        className="delete-confirmation-dialog"
        aria-labelledby="delete-history-title"
        aria-describedby="delete-history-description"
        aria-busy={pending}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
      >
        <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
          <AlertTriangle
            className="size-6"
            aria-hidden="true"
          />
        </div>

        <h2
          id="delete-history-title"
          className="mt-4 text-xl font-semibold"
        >
          Delete all interview history?
        </h2>

        <p
          id="delete-history-description"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          This permanently removes your saved interviews,
          transcripts, feedback reports and personalized
          interview context.
        </p>

        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-800">
          This action cannot be undone. Your account and
          daily usage limits will remain unchanged.
        </div>

        <label
          htmlFor="delete-history-confirmation"
          className="mt-5 block text-sm font-medium"
        >
          Type DELETE HISTORY to confirm
        </label>

        <input
          id="delete-history-confirmation"
          value={confirmation}
          onChange={(event) =>
            setConfirmation(event.target.value)
          }
          disabled={pending}
          autoComplete="off"
          spellCheck={false}
          placeholder="DELETE HISTORY"
          className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        />

        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={closeDialog}
            disabled={pending}
            autoFocus
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={
              pending || confirmation !== CONFIRMATION
            }
          >
            {pending && (
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}

            {pending ? "Deleting..." : "Delete all history"}
          </Button>
        </div>
      </dialog>
    </>
  );
}
