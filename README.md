# CrackIt

Practice with purpose.

CrackIt is an AI-powered interview preparation platform that helps candidates practice realistic voice interviews, receive personalized feedback, and track their progress over time.

**Live application:** [crackitprep.vercel.app](https://crackitprep.vercel.app)

## Features

- Real-time voice interviews powered by Gemini Live.
- Technical, behavioral, and mixed interview practice.
- Personalized questions based on role, experience level, and technology stack.
- Optional resume PDF and job description personalization.
- Live conversation transcript.
- Detailed AI-generated interview reports.
- Five-category performance scoring.
- Question-by-question analysis and suggested answers.
- Interview history and performance analytics.
- Saved interview attempt recovery and feedback retry.
- Account management and data deletion controls.
- Responsive desktop and mobile interfaces.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Firebase Authentication | Authentication |
| Cloud Firestore | Data persistence |
| Firebase Admin SDK | Server-side operations |
| Google Gemini | Interview and feedback generation |
| Gemini Live API | Real-time voice conversations |
| AI SDK | Structured AI generation |
| Zod | Schema validation |
| Vercel | Deployment |

## Getting Started

### Prerequisites

- Node.js 24 recommended
- npm
- A Firebase project
- A Google Gemini API key

Use a separate Firebase project for development whenever possible.

### Installation

```bash
git clone https://github.com/Shreyavaishya/CrackIt.git
cd CrackIt
npm ci
```

### Environment Variables

Create a `.env.local` file in the project root.

```env
# Firebase client configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Firebase Admin configuration
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Gemini configuration
GOOGLE_GENERATIVE_AI_API_KEY=

GEMINI_INTERVIEW_MODEL=gemini-3.1-flash-lite
GEMINI_INTERVIEW_FALLBACK_MODEL=gemini-3.5-flash-lite

GEMINI_FEEDBACK_MODEL=gemini-3.1-flash-lite
GEMINI_FEEDBACK_FALLBACK_MODEL=gemini-3.5-flash-lite

GEMINI_LIVE_MODEL=gemini-3.8-live
```

Choose Gemini models available to your API project. Model availability, usage limits, and pricing may vary.

Never commit private keys or API credentials.

### Development

```bash
npm run dev
```

Open http://localhost:3000.

### Production Build

```bash
npm run build
npm run start
```

## Testing

Run the unit tests and application checks:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

### Firebase Integration Tests

Install the isolated Firebase CLI tooling:

```bash
npm --prefix tools/firebase ci
```

Start the local Firebase emulators on Windows:

```powershell
& ".\tools\firebase\node_modules\.bin\firebase.cmd" emulators:start --config firebase.emulator.json --project demo-crackit --only auth,firestore
```

In another terminal:

```bash
npm run test:integration
```

The integration tests use the local demo project rather than the production Firebase database. A compatible Java runtime is required for the Firestore emulator.

## Reliability and Security

- Server-side authentication and session verification.
- HTTP-only session cookies.
- Firestore rules that deny direct client database access.
- Server-side ownership and account-state validation.
- AI model fallback for eligible generation failures.
- Interview checkpoint and feedback recovery.
- Automated authentication and database access integration tests.

## Privacy

CrackIt provides account and interview data management controls.

- [Privacy policy](https://crackitprep.vercel.app/privacy)
- [Account deletion](https://crackitprep.vercel.app/account-deletion)

AI-generated feedback is intended for interview practice and does not constitute a definitive hiring assessment.
