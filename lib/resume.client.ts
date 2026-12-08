"use client";

import {
  MAX_RESUME_BYTES,
  MAX_RESUME_PAGES,
  MAX_RESUME_CHARACTERS,
} from "@/lib/personalization";

export interface ExtractedResume {
  fileName: string;
  text: string;
  pageCount: number;
  characterCount: number;
  truncated: boolean;
}

export async function extractResume(
  file: File
): Promise<ExtractedResume> {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please select a PDF resume.");
  }

  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_RESUME_BYTES) {
    throw new Error("Your resume must be smaller than 5 MB.");
  }

  const signature = await file.slice(0, 5).text();

  if (signature !== "%PDF-") {
    throw new Error("The selected file is not a valid PDF.");
  }

  const pdfjs = await import("pdfjs-dist");

  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  const timeout = setTimeout(() => {
    void loadingTask.destroy().catch(() => {});
  }, 30_000);

  try {
    const document = await loadingTask.promise;

    if (document.numPages > MAX_RESUME_PAGES) {
      throw new Error(
        "Please upload a resume with no more than 10 pages."
      );
    }

    const pages: string[] = [];

    for (
      let pageNumber = 1;
      pageNumber <= document.numPages;
      pageNumber++
    ) {
      const page = await document.getPage(pageNumber);

      try {
        const content = await page.getTextContent();

        const text = content.items
          .map((item) => {
            if (!("str" in item)) {
              return "";
            }

            return item.str + (
              item.hasEOL ? "\n" : " "
            );
          })
          .join("");

        pages.push(text);
      } finally {
        page.cleanup();
      }
    }

    const fullText = pages
      .join("\n\n")
      .replace(/\u0000/g, "")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (fullText.length < 30) {
      throw new Error(
        "No readable resume text was found. Please use a text-based PDF or paste your resume text manually."
      );
    }

    const text = fullText
      .slice(0, MAX_RESUME_CHARACTERS)
      .trim();

    return {
      fileName: file.name,
      text,
      pageCount: document.numPages,
      characterCount: text.length,
      truncated:
        fullText.length > MAX_RESUME_CHARACTERS,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "PasswordException"
    ) {
      throw new Error(
        "Password-protected PDFs are not supported."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
    await loadingTask.destroy().catch(() => {});
  }
}

