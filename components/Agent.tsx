
"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { vapi } from "@/lib/vapi.sdk";
import { interviewer } from "@/constants";

import {
  createFeedback,
  createInterview,
} from "@/lib/actions/general.action";

enum CallStatus {
  INACTIVE = "INACTIVE",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  ENDING = "ENDING",
  FINISHED = "FINISHED",
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
}

const Agent = ({
  userName,
  userId,
  interviewId,
  feedbackId,
  type = "interview",
  questions = [],
  role = "",
  techstack = [],
}: AgentProps) => {
  const router = useRouter();

  const [callStatus, setCallStatus] = useState<CallStatus>(
    CallStatus.INACTIVE
  );

  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [partialMessage, setPartialMessage] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const messagesRef = useRef<SavedMessage[]>([]);
  const completionRef = useRef(false);
  const callStartedRef = useRef(false);

  // Register Vapi event listeners.
  useEffect(() => {
    const onCallStart = () => {
      callStartedRef.current = true;
      setErrorMessage("");
      setCallStatus(CallStatus.ACTIVE);
    };

    const onCallEnd = () => {
      setIsSpeaking(false);
      setPartialMessage("");

      if (callStartedRef.current) {
        setCallStatus(CallStatus.FINISHED);
      } else {
        setCallStatus(CallStatus.INACTIVE);
      }
    };

    const onMessage = (message: unknown) => {
      if (!message || typeof message !== "object") {
        return;
      }

      if (
        !("type" in message) ||
        message.type !== "transcript" ||
        !("transcriptType" in message) ||
        !("role" in message) ||
        !("transcript" in message)
      ) {
        return;
      }

      const messageRole = message.role;

      if (
        messageRole !== "user" &&
        messageRole !== "assistant" &&
        messageRole !== "system"
      ) {
        return;
      }

      if (typeof message.transcript !== "string") {
        return;
      }

      const content = message.transcript.trim();

      if (!content) return;

      // Show partial transcripts while someone is speaking.
      if (message.transcriptType === "partial") {
        setPartialMessage(content);
        return;
      }

      if (message.transcriptType !== "final") {
        return;
      }

      const newMessage: SavedMessage = {
        role: messageRole,
        content,
      };

      const updatedMessages = [
        ...messagesRef.current,
        newMessage,
      ];

      messagesRef.current = updatedMessages;

      setMessages(updatedMessages);
      setPartialMessage("");
    };

    const onSpeechStart = () => {
      setIsSpeaking(true);
    };

    const onSpeechEnd = () => {
      setIsSpeaking(false);
    };

    const onError = (error: unknown) => {
      console.error("Vapi error:", error);

      setErrorMessage(
        "The voice connection encountered an error."
      );

      setIsSpeaking(false);

      if (!callStartedRef.current) {
        setCallStatus(CallStatus.INACTIVE);
      }
    };

    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("message", onMessage);
    vapi.on("speech-start", onSpeechStart);
    vapi.on("speech-end", onSpeechEnd);
    vapi.on("error", onError);

    return () => {
      vapi.off("call-start", onCallStart);
      vapi.off("call-end", onCallEnd);
      vapi.off("message", onMessage);
      vapi.off("speech-start", onSpeechStart);
      vapi.off("speech-end", onSpeechEnd);
      vapi.off("error", onError);
    };
  }, []);

  // Process the interview after Vapi confirms the call ended.
  useEffect(() => {
    if (
      callStatus !== CallStatus.FINISHED ||
      completionRef.current
    ) {
      return;
    }

    completionRef.current = true;

    const handleCallFinished = async () => {
      setIsProcessing(true);

      try {
        if (!userId) {
          throw new Error("User session is unavailable.");
        }

        const transcript = [...messagesRef.current];

        if (transcript.length === 0) {
          toast.error(
            "No conversation was recorded. Please try again."
          );

          setCallStatus(CallStatus.INACTIVE);
          return;
        }

        if (type === "generate") {
          const result = await createInterview({
            userId,
            role,
            type,
            techstack,
            questions,
            transcript,
          });

          if (!result.success) {
            throw new Error("Unable to save interview.");
          }

          toast.success("Interview saved successfully.");

          router.push("/");
          router.refresh();
        } else {
          if (!interviewId) {
            throw new Error("Interview ID is missing.");
          }

          const result = await createFeedback({
            interviewId,
            userId,
            transcript,
            feedbackId,
          });

          if (!result.success || !result.feedbackId) {
            throw new Error("Unable to generate feedback.");
          }

          toast.success("Your interview feedback is ready.");

          router.push(`/interview/${interviewId}/feedback`);
          router.refresh();
        }
      } catch (error) {
        console.error("Interview completion error:", error);

        setErrorMessage(
          "Unable to save your interview. Please try again."
        );

        toast.error("Unable to process your interview.");

        setCallStatus(CallStatus.INACTIVE);
      } finally {
        setIsProcessing(false);
      }
    };

    void handleCallFinished();
  }, [
    callStatus,
    feedbackId,
    interviewId,
    questions,
    role,
    router,
    techstack,
    type,
    userId,
  ]);

  // Start a new voice call.
  const handleCall = async () => {
    if (!userId) {
      toast.error("Please sign in before starting an interview.");
      return;
    }

    if (
      callStatus === CallStatus.CONNECTING ||
      callStatus === CallStatus.ACTIVE ||
      callStatus === CallStatus.ENDING ||
      isProcessing
    ) {
      return;
    }

    if (type === "interview" && !interviewId) {
      toast.error("Interview information is missing.");
      return;
    }

    messagesRef.current = [];
    completionRef.current = false;
    callStartedRef.current = false;

    setMessages([]);
    setPartialMessage("");
    setErrorMessage("");
    setIsProcessing(false);
    setIsSpeaking(false);

    setCallStatus(CallStatus.CONNECTING);

    try {
      if (type === "generate") {
        const workflowId =
          process.env.NEXT_PUBLIC_VAPI_WORKFLOW_ID;

        if (!workflowId) {
          throw new Error("Vapi workflow ID is missing.");
        }

        await vapi.start(
          undefined,
          undefined,
          undefined,
          workflowId,
          {
            variableValues: {
              username: userName,
              userid: userId,
              role: role || "Software Engineer",
              techstack: Array.isArray(techstack)
                ? techstack.join(", ")
                : techstack,
            },
          }
        );
      } else {
        const formattedQuestions = questions
          .map((question) => `- ${question}`)
          .join("\n");

        await vapi.start(interviewer, {
          variableValues: {
            questions: formattedQuestions,
          },
        });
      }
    } catch (error) {
      console.error("Failed to start Vapi call:", error);

      setErrorMessage(
        "Unable to start the call. Check your microphone permissions and connection."
      );

      setCallStatus(CallStatus.INACTIVE);

      toast.error("Unable to start the interview.");
    }
  };

  // Wait for the call-end event before generating feedback.
  const handleDisconnect = () => {
    if (callStatus !== CallStatus.ACTIVE) {
      return;
    }

    setCallStatus(CallStatus.ENDING);

    try {
      vapi.stop();
    } catch (error) {
      console.error("Failed to disconnect call:", error);

      setCallStatus(CallStatus.ACTIVE);

      toast.error("Unable to end the call. Please try again.");
    }
  };

  const latestMessage =
    partialMessage ||
    messages[messages.length - 1]?.content ||
    "";

  const isCallBusy =
    callStatus === CallStatus.CONNECTING ||
    callStatus === CallStatus.ENDING ||
    callStatus === CallStatus.FINISHED ||
    isProcessing;

  const statusLabel = isProcessing
    ? "Saving..."
    : callStatus === CallStatus.CONNECTING
      ? "Connecting..."
      : callStatus === CallStatus.ENDING
        ? "Ending call..."
        : callStatus === CallStatus.FINISHED
          ? "Processing..."
          : "Start Call";

  return (
    <>
      <div className="call-view">
        {/* AI Interviewer */}
        <div className="card-interviewer">
          <div className="avatar">
            <Image
              src="/ai-avatar.png"
              alt="AI interviewer"
              width={65}
              height={54}
              className="object-cover"
            />

            {isSpeaking && (
              <span className="animate-speak" />
            )}
          </div>

          <h3>AI Interviewer</h3>

          <p className="text-sm opacity-70">
            {callStatus === CallStatus.ACTIVE
              ? isSpeaking
                ? "Speaking..."
                : "Listening..."
              : callStatus === CallStatus.CONNECTING
                ? "Connecting..."
                : "Ready"}
          </p>
        </div>

        {/* Candidate */}
        <div className="card-border">
          <div className="card-content">
            <Image
              src="/profile.svg"
              alt="Candidate profile"
              width={120}
              height={120}
              className="rounded-full object-cover size-[120px]"
            />

            <h3>{userName}</h3>

            <p className="text-sm opacity-70">
              Candidate
            </p>
          </div>
        </div>
      </div>

      {/* Live transcript */}
      {latestMessage && (
        <div className="transcript-border">
          <div className="transcript">
            <p
              className="transition-opacity duration-300"
              aria-live="polite"
            >
              {latestMessage}
            </p>
          </div>
        </div>
      )}

      {/* Connection error */}
      {errorMessage && (
        <div
          role="alert"
          className="w-full rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {errorMessage}
        </div>
      )}

      {/* Call controls */}
      <div className="w-full flex justify-center">
        {callStatus === CallStatus.ACTIVE ? (
          <button
            type="button"
            className="btn-disconnect"
            onClick={handleDisconnect}
          >
            End Call
          </button>
        ) : (
          <button
            type="button"
            className="relative btn-call disabled:cursor-not-allowed disabled:opacity-60"
            onClick={handleCall}
            disabled={isCallBusy}
          >
            <span
              className={cn(
                "absolute animate-ping rounded-full opacity-75",
                callStatus !== CallStatus.CONNECTING &&
                  "hidden"
              )}
            />

            <span className="relative">
              {statusLabel}
            </span>
          </button>
        )}
      </div>
    </>
  );
};

export default Agent;
