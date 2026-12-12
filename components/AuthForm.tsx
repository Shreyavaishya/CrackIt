
"use client";

import { z } from "zod";
import Link from "next/link";
import { toast } from "sonner";
import { FirebaseError } from "firebase/app";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { auth } from "@/firebase/client";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "firebase/auth";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

import {
  signIn,
  signUp,
} from "@/lib/actions/auth.action";

import FormField from "./FormField";

const authFormSchema = (type: FormType) => {
  return z.object({
    name:
      type === "sign-up"
        ? z
            .string()
            .trim()
            .min(3, "Name must contain at least 3 characters.")
            .max(100, "Name is too long.")
        : z.string().optional(),

    email: z
      .string()
      .trim()
      .email("Please enter a valid email address."),

    password: z
      .string()
      .min(
        type === "sign-up" ? 6 : 1,
        type === "sign-up"
          ? "Password must contain at least 6 characters."
          : "Please enter your password."
      ),
  });
};

export default function AuthForm({
  type,
}: {
  type: FormType;
}) {
  const router = useRouter();

  const isSignIn = type === "sign-in";
  const formSchema = authFormSchema(type);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),

    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (
    data: z.infer<typeof formSchema>
  ) => {
    try {
      if (type === "sign-up") {
        const { name, email, password } = data;

        if (!name?.trim()) {
          toast.error("Please enter your name.");
          return;
        }

        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        const idToken =
          await userCredential.user.getIdToken();

        const result = await signUp({
          uid: userCredential.user.uid,
          name: name.trim(),
          email,
          idToken,
        });

        if (!result.success) {
          await firebaseSignOut(auth).catch(
            () => undefined
          );

          toast.error(
            result.message || "Unable to create your profile."
          );

          return;
        }

        await firebaseSignOut(auth);

        toast.success(
          "Account created successfully. Please sign in."
        );

        router.push("/sign-in");
        router.refresh();

      } else {
        const { email, password } = data;

        const userCredential =
          await signInWithEmailAndPassword(
            auth,
            email,
            password
          );

        const idToken =
          await userCredential.user.getIdToken();

        if (!idToken) {
          await firebaseSignOut(auth).catch(
            () => undefined
          );

          toast.error("Sign in failed. Please try again.");
          return;
        }

        const result = await signIn({
          email,
          idToken,
        });

        if (!result.success) {
          await firebaseSignOut(auth).catch(
            () => undefined
          );

          toast.error(
            result.message || "Unable to sign in."
          );

          return;
        }

        toast.success("Signed in successfully.");

        router.push("/dashboard");
        router.refresh();
      }

    } catch (error: unknown) {
      if (error instanceof FirebaseError) {
        switch (error.code) {
          case "auth/email-already-in-use":
            toast.error("Email is already in use.");
            break;

          case "auth/weak-password":
            toast.error("Password is too weak.");
            break;

          case "auth/invalid-email":
            toast.error("Invalid email address.");
            break;

          case "auth/user-not-found":
          case "auth/wrong-password":
          case "auth/invalid-credential":
            toast.error("Incorrect email or password.");
            break;

          case "auth/too-many-requests":
            toast.error(
              "Too many attempts. Please try again later."
            );
            break;

          case "auth/network-request-failed":
            toast.error(
              "Check your internet connection and try again."
            );
            break;

          case "auth/user-disabled":
            toast.error("This account has been disabled.");
            break;

          default:
            toast.error(
              "Authentication failed. Please try again."
            );
        }
      } else {
        toast.error(
          "Something went wrong. Please try again."
        );
      }
    }
  };

  return (
    <div className="w-full">

      {/* Heading */}
      <div className="mb-9">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
          {isSignIn ? "Your workspace" : "Get started"}
        </p>

        <h1 className="text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">
          {isSignIn
            ? "Welcome back."
            : "Create your account."}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {isSignIn
            ? "Sign in to continue your interview practice."
            : "Start preparing for your next opportunity."}
        </p>
      </div>

      {/* Form */}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
          aria-busy={isSubmitting}
        >
          {!isSignIn && (
            <FormField
              control={form.control}
              name="name"
              label="Full name"
              placeholder="Your full name"
              type="text"
              autoComplete="name"
              disabled={isSubmitting}
            />
          )}

          <FormField
            control={form.control}
            name="email"
            label="Email address"
            placeholder="you@example.com"
            type="email"
            autoComplete="email"
            disabled={isSubmitting}
          />

          <FormField
            control={form.control}
            name="password"
            label="Password"
            placeholder={
              isSignIn
                ? "Enter your password"
                : "Create a password"
            }
            type="password"
            autoComplete={
              isSignIn
                ? "current-password"
                : "new-password"
            }
            disabled={isSubmitting}
          />

          {!isSignIn && (
            <p className="text-xs text-muted-foreground">
              Use at least 6 characters for your password.
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="mt-2 w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {isSignIn
                  ? "Signing in..."
                  : "Creating account..."}
              </>
            ) : (
              <>
                {isSignIn
                  ? "Sign in"
                  : "Create account"}

                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </form>
      </Form>

      {isSignIn && (
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Interrupted account deletion?{" "}
          <Link
            href="/account-deletion"
            className="font-medium text-primary hover:underline"
          >
            Resume deletion
          </Link>
        </p>
      )}

      {/* Switch authentication mode */}
      <p className="mt-7 text-center text-sm text-muted-foreground">
        {isSignIn
          ? "New to CrackIt?"
          : "Already have an account?"}

        <Link
          href={isSignIn ? "/sign-up" : "/sign-in"}
          className="ml-1.5 font-semibold text-primary underline-offset-4 hover:underline"
        >
          {isSignIn
            ? "Create an account"
            : "Sign in"}
        </Link>
      </p>

      <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
        Learn how CrackIt handles your personal information
        in our{" "}
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Privacy policy
        </Link>
        .
      </p>

      <div className="mt-9 flex items-center justify-center gap-2 border-t border-border pt-6 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" />
        Protected by Firebase Authentication
      </div>

    </div>
  );
}
