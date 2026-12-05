
import dayjs from "dayjs";
import Link from "next/link";
import Image from "next/image";

import DisplayTechIcons from "./DisplayTechIcons";
import { Button } from "./ui/button";

import { cn, getRandomInterviewCover } from "@/lib/utils";
import { getFeedbackByInterviewId } from "@/lib/actions/general.action";

const InterviewCard = async ({
  id,
  userId,
  role,
  type,
  techstack,
  createdAt,
}: InterviewCardProps) => {
  // Fetch feedback for the current user.
  let feedback: Feedback | null = null;

  if (userId && id) {
    try {
      feedback = await getFeedbackByInterviewId({
        interviewId: id,
        userId,
        id,
      });
    } catch {
      feedback = null;
    }
  }

  // Safely handle ISO dates and Firestore timestamps.
  const rawDate: unknown =
    feedback?.createdAt ?? createdAt;

  let parsedDate: Date | string | number | null = null;

  if (
    rawDate instanceof Date ||
    typeof rawDate === "string" ||
    typeof rawDate === "number"
  ) {
    parsedDate = rawDate;
  } else if (
    rawDate &&
    typeof rawDate === "object" &&
    "toDate" in rawDate &&
    typeof rawDate.toDate === "function"
  ) {
    const convertedDate = rawDate.toDate();

    if (convertedDate instanceof Date) {
      parsedDate = convertedDate;
    }
  }

  const formattedDate =
    parsedDate !== null && dayjs(parsedDate).isValid()
      ? dayjs(parsedDate).format("MMM D, YYYY")
      : "Date unavailable";

  // Normalize interview type.
  const normalizedType = /mix/i.test(type)
    ? "Mixed"
    : type;

  const badgeColor =
    {
      Behavioral: "bg-light-400",
      Mixed: "bg-light-600",
      Technical: "bg-light-800",
    }[normalizedType] || "bg-light-600";

  return (
    <div className="card-border w-[360px] max-sm:w-full min-h-96">
      <div className="card-interview">
        <div>
          {/* Interview type badge */}
          <div
            className={cn(
              "absolute top-0 right-0 w-fit px-4 py-2 rounded-bl-lg",
              badgeColor
            )}
          >
            <p className="badge-text">
              {normalizedType}
            </p>
          </div>

          {/* Interview cover */}
          <Image
            src={getRandomInterviewCover()}
            alt={`${role} interview`}
            width={90}
            height={90}
            className="rounded-full object-cover size-[90px]"
          />

          {/* Interview role */}
          <h3 className="mt-5 capitalize">
            {role} Interview
          </h3>

          {/* Interview date and score */}
          <div className="flex flex-row gap-5 mt-3">
            <div className="flex flex-row gap-2 items-center">
              <Image
                src="/calendar.svg"
                width={22}
                height={22}
                alt="Calendar"
              />

              <p>{formattedDate}</p>
            </div>

            <div className="flex flex-row gap-2 items-center">
              <Image
                src="/star.svg"
                width={22}
                height={22}
                alt="Interview score"
              />

              <p>
                {feedback?.totalScore != null
                  ? `${feedback.totalScore}/100`
                  : "Not scored"}
              </p>
            </div>
          </div>

          {/* Feedback summary */}
          <p className="line-clamp-2 mt-5">
            {feedback?.finalAssessment ||
              "You haven't taken this interview yet. Take it now to improve your skills."}
          </p>
        </div>

        {/* Technologies and interview action */}
        <div className="flex flex-row justify-between items-center gap-3">
          <DisplayTechIcons techStack={techstack} />

          <Button className="btn-primary" asChild>
            <Link
              href={
                feedback
                  ? `/interview/${id}/feedback`
                  : `/interview/${id}`
              }
            >
              {feedback
                ? "Check Feedback"
                : "View Interview"}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InterviewCard;