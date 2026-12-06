
interface Feedback {
  id: string;
  interviewId: string;
  attemptId?: string;
  userId?: string;

  totalScore: number;

  categoryScores: Array<{
    name: string;
    score: number;
    comment: string;
  }>;

  strengths: string[];
  areasForImprovement: string[];
  finalAssessment: string;

  questionAnalysis?: Array<{
    question: string;
    candidateAnswer: string;
    score: number;
    feedback: string;
    suggestedAnswer: string;
  }>;

  nextSteps?: string[];
  durationSeconds?: number;
  schemaVersion?: number;

  createdAt: string;
}

interface Interview {
  id: string;
  role: string;
  level: string;
  questions: string[];
  techstack: string[];
  createdAt: string;
  userId: string;
  type: string;
  finalized: boolean;

  duration?: number;
  visibility?: "private" | "public";
  status?: "ready";
}

interface CreateInterviewParams {
  userId: string;
  role?: string;
  type?: string;
  techstack?: string[];
  questions?: string[];
  transcript?: {
    role: string;
    content: string;
  }[];
}

interface CreateFeedbackParams {
  interviewId: string;
  userId: string;
  transcript: {
    role: string;
    content: string;
  }[];
  feedbackId?: string;
}

interface User {
  name: string;
  email: string;
  id: string;
  userId: string;
  profileURL: string;
  profileImage: string;
}

interface InterviewCardProps {
  id?: string;
  userId?: string;
  role: string;
  type: string;
  techstack: string[];
  createdAt?: string;
}

interface AgentProps {
  userName: string;
  userId?: string;
  interviewId?: string;
  feedbackId?: string;
  type?: "generate" | "interview";
  profileImage?: string;
  questions?: string[];
  role?: string;
  techstack?: string[];
}

interface RouteParams {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}

interface GetFeedbackByInterviewIdParams {
  id: string;
  userId: string;
  interviewId: string;
}

interface GetLatestInterviewsParams {
  userId: string;
  limit?: number;
}

interface SignInParams {
  email: string;
  idToken: string;
}

interface SignUpParams {
  uid: string;
  name: string;
  email: string;
  password?: string;
  idToken: string;
}

type FormType = "sign-in" | "sign-up";

interface InterviewFormProps {
  interviewId: string;
  role: string;
  level: string;
  type: string;
  techstack: string[];
  amount: number;
}

interface TechIconProps {
  techStack: string[];
}