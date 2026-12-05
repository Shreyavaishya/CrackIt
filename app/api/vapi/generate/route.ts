
export async function POST() {
  return Response.json(
    {
      success: false,
      error:
        "This endpoint has been retired. " +
        "Create interviews through the interview setup page.",
    },
    { status: 410 }
  );
}

export async function GET() {
  return Response.json(
    {
      success: false,
      status: "retired",
    },
    { status: 410 }
  );
}