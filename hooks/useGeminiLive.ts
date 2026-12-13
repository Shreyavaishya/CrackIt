
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  GoogleGenAI,
  type Session,
} from "@google/genai";

import {
  decodePCM,
  encodePCM,
  resampleAudio,
} from "@/lib/audio/pcm";

import {
  safelyDisconnect,
  safelyStopStream,
  safelyStopSource,
  safelyDisposeWorklet,
  safelyCloseAudioContext,
} from "@/lib/audio/cleanup";

export type LiveStatus =
  | "idle"
  | "connecting"
  | "active"
  | "ended"
  | "error";

export interface TranscriptMessage {
  role: "user" | "assistant";
  content: string;
}

export function useGeminiLive(interviewId: string, initialDuration = 15) {
  const [status, setStatus] = useState<LiveStatus>("idle");
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(initialDuration);

  const [messages, setMessages] = useState<
    TranscriptMessage[]
  >([]);

  const sessionRef = useRef<Session | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);

  const workletRef = useRef<AudioWorkletNode | null>(null);

  const microphoneRef =
    useRef<MediaStreamAudioSourceNode | null>(null);

  const silentOutputRef =
    useRef<GainNode | null>(null);

  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(
    new Set()
  );

  const nextPlaybackRef = useRef(0);
  const mutedRef = useRef(false);
  const runningRef = useRef(false);
  const generationRef = useRef(0);
  const startedAtRef = useRef(0);

  const startupTimerRef = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const requestControllerRef =
    useRef<AbortController | null>(null);

  const clearStartupTimer = useCallback(() => {
    if (startupTimerRef.current !== null) {
      clearTimeout(startupTimerRef.current);
      startupTimerRef.current = null;
    }
  }, []);

  const transcriptRef = useRef<TranscriptMessage[]>([]);

  const stopPlayback = useCallback(() => {
    const sources = [...sourcesRef.current];

    sourcesRef.current.clear();
    nextPlaybackRef.current = 0;

    for (const source of sources) {
      safelyStopSource(source);
    }

    setSpeaking(false);
  }, []);

  const cleanup = useCallback(() => {
    // Invalidate callbacks before releasing resources.
    runningRef.current = false;
    generationRef.current += 1;

    clearStartupTimer();

    const controller = requestControllerRef.current;
    const session = sessionRef.current;
    const stream = streamRef.current;
    const microphone = microphoneRef.current;
    const worklet = workletRef.current;
    const silentOutput = silentOutputRef.current;
    const input = inputContextRef.current;
    const output = outputContextRef.current;

    // Detach references before disposal.
    requestControllerRef.current = null;
    sessionRef.current = null;
    streamRef.current = null;
    microphoneRef.current = null;
    workletRef.current = null;
    silentOutputRef.current = null;
    inputContextRef.current = null;
    outputContextRef.current = null;

    try {
      controller?.abort();
    } catch {
      // Request may already be finished.
    }

    // Release microphone access immediately.
    safelyStopStream(stream);

    // Disconnect the input audio graph.
    safelyDisposeWorklet(worklet);
    safelyDisconnect(microphone);
    safelyDisconnect(silentOutput);

    // Stop all queued AI audio.
    stopPlayback();

    try {
      session?.close();
    } catch {
      // Connection may already be closed.
    }

    safelyCloseAudioContext(input);

    if (output !== input) {
      safelyCloseAudioContext(output);
    }
  }, [stopPlayback, clearStartupTimer]);

  const appendTranscript = useCallback(
    (role: TranscriptMessage["role"], text: string) => {
      if (!text) return;

      const updated = [...transcriptRef.current];
      const last = updated[updated.length - 1];

      if (last?.role === role) {
        updated[updated.length - 1] = {
          role,
          content: last.content + text,
        };
      } else {
        updated.push({ role, content: text });
      }

      transcriptRef.current = updated;
      setMessages(updated);
    },
    []
  );

  const playAudio = useCallback(
    (base64: string, mimeType?: string) => {
      const context = outputContextRef.current;
      const generation = generationRef.current;

      if (
        !runningRef.current ||
        !context ||
        context.state === "closed"
      ) {
        return;
      }

      const samples = decodePCM(base64);

      if (!samples.length) return;

      const rateMatch = mimeType?.match(/rate=(\d+)/);
      const sampleRate = rateMatch
        ? Number(rateMatch[1])
        : 24000;

      const buffer = context.createBuffer(
        1,
        samples.length,
        sampleRate
      );

      buffer.getChannelData(0).set(samples);

      const source = context.createBufferSource();

      source.buffer = buffer;
      source.connect(context.destination);

      const startTime = Math.max(
        context.currentTime + 0.025,
        nextPlaybackRef.current
      );

      nextPlaybackRef.current =
        startTime + buffer.duration;

      sourcesRef.current.add(source);
      setSpeaking(true);

      source.onended = () => {
        source.onended = null;
        safelyDisconnect(source);

        if (
          !runningRef.current ||
          generationRef.current !== generation ||
          outputContextRef.current !== context
        ) {
          return;
        }

        const wasTracked = sourcesRef.current.delete(source);

        if (wasTracked && sourcesRef.current.size === 0) {
          setSpeaking(false);
        }
      };

      source.start(startTime);
    },
    []
  );

  const stop = useCallback(() => {
  if (startedAtRef.current > 0) {
    setElapsed(
      Math.floor(
        (Date.now() - startedAtRef.current) / 1000
      )
    );

    startedAtRef.current = 0;
  }

  cleanup();
  setStatus("ended");

  return [...transcriptRef.current];
}, [cleanup]);

  const start = useCallback(async (voiceConsent: boolean) => {
    if (voiceConsent !== true) {
      setError("Please agree to voice and AI processing before starting.");
      return;
    }

    if (runningRef.current) return;

    if (!navigator.onLine) {
      setError(
        "You are offline. Restore your internet connection and try again."
      );
      setStatus("error");
      return;
    }

    cleanup();

    const generation = generationRef.current;

    runningRef.current = true;
    mutedRef.current = false;
    transcriptRef.current = [];
    startedAtRef.current = 0;

    setStatus("connecting");
    setError("");
    setMuted(false);
    setMessages([]);
    setElapsed(0);

    const isCurrent = () =>
      runningRef.current &&
      generationRef.current === generation;

    const fail = (message: string) => {
      if (!isCurrent()) return;

      if (startedAtRef.current > 0) {
        setElapsed(
          Math.floor(
            (Date.now() - startedAtRef.current) / 1000
          )
        );

        startedAtRef.current = 0;
      }

      cleanup();
      setError(message);
      setStatus("error");
    };

    const setStartupDeadline = (
      timeoutMs: number,
      message: string
    ) => {
      clearStartupTimer();

      startupTimerRef.current = setTimeout(() => {
        fail(message);
      }, timeoutMs);
    };

    setStartupDeadline(
      45000,
      "Microphone setup timed out. Check your microphone permissions and try again."
    );

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Microphone access requires localhost or HTTPS."
        );
      }

      const outputContext = new AudioContext();
      outputContextRef.current = outputContext;

      await outputContext.resume();

      if (!isCurrent()) return;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!isCurrent()) {
        safelyStopStream(stream);
        return;
      }

      streamRef.current = stream;

      const audioTracks = stream.getAudioTracks();

      if (
        audioTracks.length === 0 ||
        audioTracks.every((track) => track.readyState === "ended")
      ) {
        fail("No active microphone was found. Check your audio device and try again.");
        return;
      }

      for (const track of audioTracks) {
        track.onended = () => {
          if (!isCurrent()) return;

          if (
            audioTracks.every(
              (audioTrack) => audioTrack.readyState === "ended"
            )
          ) {
            fail(
              "Microphone access was lost. Reconnect your microphone or restore its permission. Your captured conversation has been preserved."
            );
          }
        };
      }

      const inputContext = new AudioContext();

      inputContextRef.current = inputContext;

      await inputContext.audioWorklet.addModule(
        "/worklets/pcm-processor.js"
      );

      await inputContext.resume();

      if (!isCurrent()) return;

      setStartupDeadline(
        20000,
        "The interview server took too long to respond. Please try again."
      );

      const controller = new AbortController();
      requestControllerRef.current = controller;

      const response = await fetch("/api/live/token", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          interviewId,
          voiceConsent,
        }),
      });

      const result = await response.json();

      if (!isCurrent()) return;

      requestControllerRef.current = null;

      if (!response.ok || !result.token) {
        throw new Error(
          result.error || "Unable to initialize interview."
        );
      }

      setDuration(result.duration ?? 15);

      const ai = new GoogleGenAI({
        apiKey: result.token,
        httpOptions: {
          apiVersion: "v1alpha",
        },
      });

      let setupReady = false;
      let connectedSession: Session | null = null;
      let activated = false;

      const activate = () => {
        if (
          !isCurrent() ||
          !setupReady ||
          !connectedSession ||
          activated
        ) {
          return;
        }

        activated = true;

        const session = connectedSession;

        const microphone =
          inputContext.createMediaStreamSource(stream);

        microphoneRef.current = microphone;

        const worklet = new AudioWorkletNode(
          inputContext,
          "pcm-processor"
        );

        workletRef.current = worklet;

        worklet.onprocessorerror = () => {
          if (!isCurrent()) return;

          fail(
            "Microphone audio processing stopped unexpectedly. Your captured conversation has been preserved."
          );
        };

        worklet.port.onmessageerror = () => {
          if (!isCurrent()) return;

          fail("Unable to process microphone audio. Please try again.");
        };

        const silentOutput = inputContext.createGain();
        silentOutputRef.current = silentOutput;
        silentOutput.gain.value = 0;

        microphone.connect(worklet);
        worklet.connect(silentOutput);
        silentOutput.connect(inputContext.destination);

        worklet.port.onmessage = (
          event: MessageEvent<Float32Array>
        ) => {
          if (!isCurrent() || mutedRef.current) return;

          try {
            const samples = resampleAudio(
              event.data,
              inputContext.sampleRate,
              16000
            );

            if (!samples.length) return;

            session.sendRealtimeInput({
              audio: {
                data: encodePCM(samples),
                mimeType: "audio/pcm;rate=16000",
              },
            });
          } catch {
            if (!isCurrent()) return;

            fail("Audio connection was interrupted.");
          }
        };

        clearStartupTimer();

        startedAtRef.current = Date.now();
        setStatus("active");

        session.sendRealtimeInput({
          text: "Please begin the mock interview.",
        });
      };

      setStartupDeadline(
        20000,
        "The AI interviewer could not connect in time. Please try again."
      );

      const session = await ai.live.connect({
        model: result.model,

        callbacks: {
          onopen() {
            // Wait for setupComplete before sending audio.
          },

          onmessage(message) {
            if (!isCurrent()) return;

            try {

            if (message.setupComplete) {
              setupReady = true;
              activate();
            }

            const content = message.serverContent;

            if (!content) return;

            if (content.interrupted) {
              stopPlayback();
            }

            if (content.inputTranscription?.text) {
              appendTranscript(
                "user",
                content.inputTranscription.text
              );
            }

            if (content.outputTranscription?.text) {
              appendTranscript(
                "assistant",
                content.outputTranscription.text
              );
            }

            if (!content.interrupted) {
              for (const part of content.modelTurn?.parts ?? []) {
                const audio = part.inlineData;

                if (
                  audio?.data &&
                  audio.mimeType?.startsWith("audio/")
                ) {
                  playAudio(audio.data, audio.mimeType);
                }
              }
            }
            } catch {
              fail(
                "Unable to process the live interview response. Please try again."
              );
            }
          },

          onerror() {
            if (!isCurrent()) return;

            fail("The live connection encountered an error.");
          },

          onclose(event) {
            if (!isCurrent()) return;

            if (!activated) {
              fail("The AI connection closed before the interview started.");
              return;
            }

            if (event.code === 1000) {
              stop();
            } else {
              fail(
                `Voice connection closed (${event.code}). Your available transcript has been preserved.`
              );
            }
          },
        },
      });

      if (!isCurrent()) {
        try {
          session.close();
        } catch {
          // Outdated session may already be closed.
        }

        return;
      }

      connectedSession = session;
      sessionRef.current = session;

      activate();
    } catch (cause) {
      if (!isCurrent()) return;

      fail(
        cause instanceof Error
          ? cause.message
          : "Unable to start voice interview."
      );
    }
  }, [
    interviewId,
    appendTranscript,
    cleanup,
    playAudio,
    stopPlayback,
    stop,
    clearStartupTimer,
  ]);

  useEffect(() => {
    const handleOffline = () => {
      if (!runningRef.current) return;

      if (startedAtRef.current > 0) {
        setElapsed(
          Math.floor(
            (Date.now() - startedAtRef.current) / 1000
          )
        );

        startedAtRef.current = 0;
      }

      cleanup();

      setError(
        "Your internet connection was lost. Any captured conversation has been preserved on this page."
      );

      setStatus("error");
    };

    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("offline", handleOffline);
    };
  }, [cleanup]);

  const cancelConnection = useCallback(() => {
    if (!runningRef.current || startedAtRef.current > 0) {
      return;
    }

    cleanup();

    startedAtRef.current = 0;
    mutedRef.current = false;
    transcriptRef.current = [];

    setElapsed(0);
    setMuted(false);
    setMessages([]);
    setError("");
    setStatus("idle");
  }, [cleanup]);

  const toggleMute = useCallback(() => {
    if (
      !runningRef.current ||
      startedAtRef.current <= 0 ||
      !streamRef.current
    ) {
      return;
    }

    const next = !mutedRef.current;

    mutedRef.current = next;
    setMuted(next);

    streamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });

    if (next) {
      try {
        sessionRef.current?.sendRealtimeInput({
          audioStreamEnd: true,
        });
      } catch {
        // Connection may already be closing.
      }
    }
  }, []);

  useEffect(() => {
    if (status !== "active") return;

    const generation = generationRef.current;

    const timer = window.setInterval(() => {
      if (
        !runningRef.current ||
        generationRef.current !== generation ||
        startedAtRef.current <= 0
      ) {
        return;
      }

      const seconds = Math.max(
        0,
        Math.floor(
          (Date.now() - startedAtRef.current) / 1000
        )
      );

      setElapsed(seconds);

      if (seconds >= duration * 60) {
        stop();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [status, duration, stop]);

  useEffect(() => {
    const handlePageHide = () => {
      if (!runningRef.current) return;

      if (startedAtRef.current > 0) {
        setElapsed(
          Math.max(
            0,
            Math.floor(
              (Date.now() - startedAtRef.current) / 1000
            )
          )
        );
      }

      startedAtRef.current = 0;

      cleanup();

      setError(
        "The interview was interrupted because you left the page."
      );

      setStatus("error");
    };

    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      cleanup();
    };
  }, [cleanup]);

  return {
    status,
    error,
    muted,
    speaking,
    elapsed,
    duration,
    messages,
    start,
    stop,
    cancelConnection,
    toggleMute,
  };
}
