
"use client";

import { z } from "zod";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { FirebaseError } from "firebase/app";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";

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

const AuthForm = ({ type }: { type: FormType }) => {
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

        // Create the Firebase authentication account.
        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        const idToken =
          await userCredential.user.getIdToken();

        // Create the verified Firestore user profile.
        const result = await signUp({
          uid: userCredential.user.uid,
          name: name.trim(),
          email,
          idToken,
        });

        if (!result.success) {
          await firebaseSignOut(auth).catch(() => undefined);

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

        // Authenticate with Firebase.
        const userCredential =
          await signInWithEmailAndPassword(
            auth,
            email,
            password
          );

        const idToken =
          await userCredential.user.getIdToken();

        if (!idToken) {
          await firebaseSignOut(auth).catch(() => undefined);

          toast.error("Sign in failed. Please try again.");
          return;
        }

        // Establish the secure server session.
        const result = await signIn({
          email,
          idToken,
        });

        if (!result.success) {
          await firebaseSignOut(auth).catch(() => undefined);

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
    <div className="card-border lg:min-w-[566px]">
      <div className="flex flex-col gap-6 card py-14 px-10">
        {/* Branding */}
        <div className="flex flex-row gap-2 justify-center items-center">
          <Image
            src="/logo.png"
            alt="CrackIt logo"
            height={34}
            width={43}
            className="h-[34px] w-auto object-contain"
          />

          <h2 className="text-primary-100">
            CrackIt
          </h2>
        </div>

        <h3>Practice job interviews with AI</h3>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="w-full space-y-6 mt-4 form"
          >
            {!isSignIn && (
              <FormField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Your Name"
                type="text"
              />
            )}

            <FormField
              control={form.control}
              name="email"
              label="Email"
              placeholder="Your email address"
              type="email"
            />

            <FormField
              control={form.control}
              name="password"
              label="Password"
              placeholder="Enter your password"
              type="password"
            />

            <Button
              className="btn"
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting
                ? "Please wait..."
                : isSignIn
                  ? "Sign In"
                  : "Create an Account"}
            </Button>
          </form>
        </Form>

        <p className="text-center">
          {isSignIn
            ? "No account yet?"
            : "Have an account already?"}

          <Link
            href={isSignIn ? "/sign-up" : "/sign-in"}
            className="font-bold text-user-primary ml-1"
          >
            {isSignIn ? "Sign Up" : "Sign In"}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AuthForm;

