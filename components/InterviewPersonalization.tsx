"use client";

import { useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  X,
  AlertCircle,
  BriefcaseBusiness,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  MAX_RESUME_CHARACTERS,
  MAX_JOB_DESCRIPTION_CHARACTERS,
} from "@/lib/personalization";

interface Props {
  resumeText: string;
  jobDescription: string;
  onResumeChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  onExtractingChange: (value: boolean) => void;
  disabled: boolean;
}

const textareaClass =
  "w-full resize-y rounded-lg border border-input bg-background px-3 py-3 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

export default function InterviewPersonalization({
  resumeText,
  jobDescription,
  onResumeChange,
  onJobDescriptionChange,
  onExtractingChange,
  disabled,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const extractingRef = useRef(false);

  const [fileName, setFileName] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleFile(file: File) {
    if (extractingRef.current || disabled) return;

    extractingRef.current = true;
    setExtracting(true);
    onExtractingChange(true);
    setError("");
    setNotice("");

    try {
      const { extractResume } = await import(
        "@/lib/resume.client"
      );

      const result = await extractResume(file);

      setFileName(result.fileName);
      setPageCount(result.pageCount);
      onResumeChange(result.text);

      if (result.truncated) {
        setNotice(
          "The resume exceeded the text limit and was shortened. Review the extracted text before continuing."
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to read this PDF. Try pasting your resume text instead."
      );
    } finally {
      extractingRef.current = false;
      setExtracting(false);
      onExtractingChange(false);

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  }

  function clearResume() {
    setFileName("");
    setPageCount(0);
    setError("");
    setNotice("");
    onResumeChange("");

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
          03
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">
              Personalize your interview
            </h2>

            <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
              Optional
            </span>
          </div>

          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Add your professional background or a target job
            description for more relevant questions.
          </p>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-2">
          <FileText className="size-4 text-primary" />

          <h3 className="text-sm font-medium">
            Your resume
          </h3>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,application/pdf"
          disabled={disabled || extracting}
          className="hidden"
          aria-label="Choose PDF resume"
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) {
              void handleFile(file);
            }
          }}
        />

        {extracting ? (
          <div
            role="status"
            className="flex flex-col items-center rounded-xl border border-border bg-muted/40 px-5 py-8 text-center"
          >
            <Loader2 className="size-7 text-primary motion-safe:animate-spin" />

            <p className="mt-3 text-sm font-medium">
              Reading your resume...
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Extracting text directly in your browser.
            </p>
          </div>
        ) : fileName ? (
          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-5" />
            </span>

            <div className="min-w-0 flex-1">
              <p
                title={fileName}
                className="truncate text-sm font-medium"
              >
                {fileName}
              </p>

              <p className="mt-1 flex items-center gap-1 text-xs text-primary">
                <CheckCircle2 className="size-3.5 shrink-0" />
                {pageCount} {pageCount === 1 ? "page" : "pages"} extracted
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={disabled}
              aria-label="Remove resume"
              onClick={clearResume}
            >
              <X className="size-4" />
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-primary/25 bg-primary/[0.025] px-5 py-7 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
              <UploadCloud className="size-6" />
            </span>

            <p className="mt-3 text-sm font-medium">
              Upload your resume
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              PDF only - Up to 5 MB and 10 pages
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              className="mt-4"
              onClick={() => fileInput.current?.click()}
            >
              Choose PDF
            </Button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg bg-danger-surface p-3 text-xs leading-relaxed text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-warning-surface p-3 text-xs leading-relaxed text-warning"
          >
            {notice}
          </p>
        )}

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="resume-text"
              className="text-sm font-medium"
            >
              {fileName ? "Review extracted text" : "Or paste resume text"}
            </label>

            {resumeText && (
              <button
                type="button"
                disabled={disabled || extracting}
                onClick={clearResume}
                className="text-xs text-muted-foreground hover:text-destructive"
              >
                Clear
              </button>
            )}
          </div>

          <textarea
            id="resume-text"
            rows={5}
            value={resumeText}
            disabled={disabled || extracting}
            maxLength={MAX_RESUME_CHARACTERS}
            onChange={(event) =>
              onResumeChange(event.target.value)
            }
            placeholder="Paste relevant skills, projects, education and professional experience..."
            className={textareaClass}
            aria-describedby="resume-help"
          />

          <div
            id="resume-help"
            className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"
          >
            <span>
              Remove contact details and unnecessary personal information.
            </span>

            <span className="tabular-nums">
              {resumeText.length.toLocaleString("en-US")}/15,000
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 border-t border-border pt-6">
        <div className="mb-3 flex items-center gap-2">
          <BriefcaseBusiness className="size-4 text-primary" />

          <label
            htmlFor="job-description"
            className="text-sm font-medium"
          >
            Job description
          </label>
        </div>

        <textarea
          id="job-description"
          rows={6}
          value={jobDescription}
          disabled={disabled}
          maxLength={MAX_JOB_DESCRIPTION_CHARACTERS}
          onChange={(event) =>
            onJobDescriptionChange(event.target.value)
          }
          placeholder="Paste the job responsibilities, required qualifications and preferred skills..."
          className={textareaClass}
          aria-describedby="job-description-help"
        />

        <div
          id="job-description-help"
          className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"
        >
          <span>
            Questions will focus on relevant job requirements.
          </span>

          <span className="tabular-nums">
            {jobDescription.length.toLocaleString("en-US")}/10,000
          </span>
        </div>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl bg-muted/60 p-4">
        <LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary" />

        <div>
          <p className="text-xs font-medium">
            How your information is used
          </p>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Your PDF is processed in your browser. When you
            generate an interview, the text above is sent to
            Google Gemini. Generated questions and a professional
            summary are saved with your private interview.
            The original PDF and raw input text are not saved
            in our interview database.
          </p>
        </div>
      </div>
    </section>
  );
}
