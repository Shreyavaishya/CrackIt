import { ImageResponse } from "next/og";

export const alt =
  "CrackIt — AI-powered mock interviews and personalized feedback";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F8F9F7",
          color: "#171B19",
          padding: "64px 76px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: "-2px",
          }}
        >
          CrackIt
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <div
            style={{
              fontSize: 30,
              color: "#486A57",
            }}
          >
            AI-powered mock interviews
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 84,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-4px",
            }}
          >
            <span>Practice with</span>
            <span>purpose.</span>
          </div>

          <div
            style={{
              fontSize: 28,
              color: "#59635D",
            }}
          >
            Real conversations. Personalized feedback.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 24,
            color: "#59635D",
          }}
        >
          crackitprep.vercel.app
        </div>
      </div>
    ),
    size
  );
}
