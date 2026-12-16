import type { Metadata } from "next";

import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create your CrackIt account and start practicing AI-powered mock interviews.",
};

export default function SignUpPage() {
  return <AuthForm type="sign-up" />;
}
