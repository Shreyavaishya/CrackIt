"use client";

import { clearAllInterviewCheckpoints } from "@/lib/interview-checkpoint.client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Loader2,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  FirebaseError,
  initializeApp,
  deleteApp,
} from "firebase/app";

import {
  signInWithEmailAndPassword,
  initializeAuth,
  inMemoryPersistence,
  signOut as firebaseSignOut,
} from "firebase/auth";

import { auth } from "@/firebase/client";
import { Button } from "@/components/ui/button";
import {
  deleteAccount,
  resumeAccountDeletion,
} from "@/lib/actions/account.action";

const CONFIRMATION = "DELETE ACCOUNT";

interface Props {
  email?: string;
  recovery?: boolean;
}

export default function DeleteAccountButton({
  email = "",
  recovery = false,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(false);

  const [accountEmail, setAccountEmail] = useState(email);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);

  function openDialog() {
    setPassword("");
    setConfirmation("");
    setError("");
    setShowPassword(false);

    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (pendingRef.current) return;

    setPassword("");
    setConfirmation("");
    setShowPassword(false);

    dialogRef.current?.close();
  }

  async function handleDelete() {
    if (
      pendingRef.current ||
      confirmation !== CONFIRMATION ||
      !password ||
      !accountEmail.trim()
    ) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError("");

    try {
      const verificationApp = initializeApp(
        auth.app.options,
        `deletion-verification-${crypto.randomUUID()}`
      );

      let idToken: string;

      try {
        const verificationAuth = initializeAuth(
          verificationApp,
          {
            persistence: inMemoryPersistence,
          }
        );

        const credential =
          await signInWithEmailAndPassword(
            verificationAuth,
            accountEmail.trim(),
            password
          );

        idToken = await credential.user.getIdToken(true);
      } finally {
        await deleteApp(verificationApp).catch(
          () => undefined
        );
      }

      setPassword("");
      setStarted(true);

      const action = recovery
        ? resumeAccountDeletion
        : deleteAccount;

      const result = await action(
        confirmation,
        idToken
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      await firebaseSignOut(auth).catch(
        () => undefined
      );

      clearAllInterviewCheckpoints();

      toast.success("Your account has been deleted.");

      window.location.replace("/");
    } catch (error: unknown) {
      if (error instanceof FirebaseError) {
        switch (error.code) {
          case "auth/invalid-credential":
          case "auth/wrong-password":
          case "auth/user-not-found":
            setError("Incorrect email or password.");
            break;

          case "auth/too-many-requests":
            setError(
              "Too many attempts. Please try again later."
            );
            break;

          case "auth/network-request-failed":
            setError(
              "Check your internet connection and try again."
            );
            break;

          default:
            setError(
              "Authentication failed. Please try again."
            );
        }
      } else {
        setError(
          "Unable to confirm deletion. Use the recovery page if deletion was interrupted."
        );
      }
    } finally {
      setPassword("");
      setShowPassword(false);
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
        {recovery ? "Resume deletion" : "Delete account"}
      </Button>

      <dialog
        ref={dialogRef}
        className="delete-confirmation-dialog"
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-description"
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
          id="delete-account-title"
          className="mt-4 text-xl font-semibold"
        >
          {recovery
            ? "Resume account deletion"
            : "Delete your account?"}
        </h2>

        <p
          id="delete-account-description"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          Your profile, interviews, transcripts, feedback
          and authentication account will be removed
          from CrackIt&apos;s active systems.
        </p>

        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-800">
          This action cannot be undone. A minimal
          deletion record may be retained to prevent
          your deleted account from being recreated.
        </div>

        <label
          htmlFor="delete-account-email"
          className="mt-5 block text-sm font-medium"
        >
          Email address
        </label>

        <input
          id="delete-account-email"
          type="email"
          autoComplete="username"
          value={accountEmail}
          readOnly={!recovery}
          disabled={pending}
          onChange={(event) =>
            setAccountEmail(event.target.value)
          }
          className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        />

        <label
          htmlFor="delete-account-password"
          className="mt-4 block text-sm font-medium"
        >
          Confirm your password
        </label>

        <div className="relative mt-2">
          <input
            id="delete-account-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            disabled={pending}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Enter your current password"
            className="h-11 w-full rounded-lg border border-input bg-background pl-3 pr-11 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />

          <button
            type="button"
            disabled={pending}
            aria-label={
              showPassword
                ? "Hide password"
                : "Show password"
            }
            onClick={() =>
              setShowPassword((value) => !value)
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>

        <label
          htmlFor="delete-account-confirmation"
          className="mt-4 block text-sm font-medium"
        >
          Type DELETE ACCOUNT to confirm
        </label>

        <input
          id="delete-account-confirmation"
          value={confirmation}
          disabled={pending}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) =>
            setConfirmation(event.target.value)
          }
          placeholder="DELETE ACCOUNT"
          className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        />

        {pending && (
          <p
            role="status"
            className="mt-4 text-sm text-muted-foreground"
          >
            Removing your account data. Please keep
            this page open.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {started && !pending && !recovery && (
          <Link
            href="/account-deletion"
            className="mt-3 block text-sm font-medium text-primary underline underline-offset-4"
          >
            Resume interrupted deletion
          </Link>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={closeDialog}
            disabled={pending}
            autoFocus
          >
            {started ? "Close" : "Cancel"}
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={
              pending ||
              !password ||
              !accountEmail.trim() ||
              confirmation !== CONFIRMATION
            }
          >
            {pending && (
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}

            {pending
              ? "Deleting..."
              : started || recovery
                ? "Continue deletion"
                : "Delete account"}
          </Button>
        </div>
      </dialog>
    </>
  );
}
