
import dayjs from "dayjs";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";

import {
  getFeedbackByInterviewId,
  getInterviewById,
} from "@/lib/actions/general.action";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/actions/auth.action";

const Feedback = async ({ params }: RouteParams) => {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) redirect("/sign-in");

  const interview = await getInterviewById(id);

  if (!interview) redirect("/");

  const feedback = await getFeedbackByInterviewId({
    id,
    interviewId: id,
    userId: user.id,
  });

  if (!feedback) {
    return (
      <section className="section-feedback">
        <h1 className="text-3xl font-semibold">
          Feedback unavailable
        </h1>

        <p>
          Complete this interview to receive your personalized
          feedback and performance report.
        </p>

        <div className="buttons">
          <Button asChild className="btn-secondary flex-1">
            <Link href="/">Back to dashboard</Link>
          </Button>

          <Button asChild className="btn-primary flex-1">
            <Link href={`/interview/${id}`}>
              Take Interview
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="section-feedback">
      <div className="flex flex-row justify-center">
        <h1 className="text-4xl font-semibold">
          Feedback on the Interview -{" "}
          <span className="capitalize">
            {interview.role}
          </span>{" "}
          Interview
        </h1>
      </div>

      <div className="flex flex-row justify-center">
        <div className="flex flex-row gap-5">
          <div className="flex flex-row gap-2 items-center">
            <Image
              src="/star.svg"
              width={22}
              height={22}
              alt="Score"
            />

            <p>
              Overall Impression:{" "}
              <span className="text-primary-200 font-bold">
                {feedback.totalScore}
              </span>
              /100
            </p>
          </div>

          <div className="flex flex-row gap-2 items-center">
            <Image
              src="/calendar.svg"
              width={22}
              height={22}
              alt="Date"
            />

            <p>
              {feedback.createdAt &&
              dayjs(feedback.createdAt).isValid()
                ? dayjs(feedback.createdAt).format(
                    "MMM D, YYYY h:mm A"
                  )
                : "N/A"}
            </p>
          </div>
        </div>
      </div>

      <hr />

      <p>{feedback.finalAssessment}</p>

      <div className="flex flex-col gap-4">
        <h2>Breakdown of the Interview:</h2>

        {feedback.categoryScores?.map((category, index) => (
          <div key={`${category.name}-${index}`}>
            <p className="font-bold">
              {index + 1}. {category.name} ({category.score}/100)
            </p>

            <p>{category.comment}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <h3>Strengths</h3>

        <ul>
          {feedback.strengths?.map((strength, index) => (
            <li key={index}>{strength}</li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3>Areas for Improvement</h3>

        <ul>
          {feedback.areasForImprovement?.map((area, index) => (
            <li key={index}>{area}</li>
          ))}
        </ul>
      </div>

      <div className="buttons">
        <Button asChild className="btn-secondary flex-1">
          <Link
            href="/"
            className="flex w-full justify-center"
          >
            <span className="text-sm font-semibold text-primary-200 text-center">
              Back to dashboard
            </span>
          </Link>
        </Button>

        <Button asChild className="btn-primary flex-1">
          <Link
            href={`/interview/${id}`}
            className="flex w-full justify-center"
          >
            <span className="text-sm font-semibold text-black text-center">
              Retake Interview
            </span>
          </Link>
        </Button>
      </div>
    </section>
  );
};

export default Feedback;
