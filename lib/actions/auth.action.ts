
"use server";

import { auth, db } from "@/firebase/admin";
import { cookies } from "next/headers";

// Session duration: 7 days.
const SESSION_DURATION = 60 * 60 * 24 * 7;

// Create a secure Firebase session cookie.
export async function setSessionCookie(idToken: string) {
  await auth.verifyIdToken(idToken, true);

  const cookieStore = await cookies();

  const sessionCookie = await auth.createSessionCookie(
    idToken,
    {
      expiresIn: SESSION_DURATION * 1000,
    }
  );

  cookieStore.set("session", sessionCookie, {
    maxAge: SESSION_DURATION,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
}

// Create a verified user profile.
export async function signUp(params: SignUpParams) {
  const { uid, name, email, idToken } = params;

  try {
    if (
      typeof uid !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof idToken !== "string"
    ) {
      return {
        success: false,
        message: "Invalid account information.",
      };
    }

    const claims = await auth.verifyIdToken(
      idToken,
      true
    );

    if (
      claims.uid !== uid ||
      !claims.email ||
      claims.email.toLowerCase() !==
        email.trim().toLowerCase()
    ) {
      return {
        success: false,
        message: "Invalid authentication credentials.",
      };
    }

    const normalizedName = name.trim();

    if (
      normalizedName.length < 3 ||
      normalizedName.length > 100
    ) {
      return {
        success: false,
        message: "Please enter a valid name.",
      };
    }

    const userRef = db
      .collection("users")
      .doc(claims.uid);

    // Avoid duplicate profiles and preserve existing data.
    await db.runTransaction(async (transaction) => {
      const userRecord = await transaction.get(userRef);

      if (!userRecord.exists) {
        transaction.set(userRef, {
          name: normalizedName,
          email: claims.email,
          userId: claims.uid,
          profileURL: "/profile.svg",
          profileImage: "/profile.svg",
          createdAt: new Date().toISOString(),
        });
      }
    });

    return {
      success: true,
      message: "Account created successfully.",
    };
  } catch {
    return {
      success: false,
      message: "Unable to create account. Please try again.",
    };
  }
}

// Verify credentials and establish a session.
export async function signIn(params: SignInParams) {
  const { email, idToken } = params;

  try {
    if (
      typeof email !== "string" ||
      typeof idToken !== "string"
    ) {
      return {
        success: false,
        message: "Invalid authentication credentials.",
      };
    }

    const claims = await auth.verifyIdToken(
      idToken,
      true
    );

    if (
      !claims.email ||
      claims.email.toLowerCase() !==
        email.trim().toLowerCase()
    ) {
      return {
        success: false,
        message: "Invalid authentication credentials.",
      };
    }

    const userDoc = await db
      .collection("users")
      .doc(claims.uid)
      .get();

    if (!userDoc.exists) {
      return {
        success: false,
        message: "Account profile not found.",
      };
    }

    await setSessionCookie(idToken);

    return {
      success: true,
      message: "Signed in successfully.",
    };
  } catch {
    return {
      success: false,
      message: "Failed to sign in. Please try again.",
    };
  }
}

// Remove the server session cookie.
export async function signOut() {
  const cookieStore = await cookies();

  cookieStore.delete("session");
}

// Retrieve the authenticated user.
export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();

  const sessionCookie =
    cookieStore.get("session")?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    const decodedClaims =
      await auth.verifySessionCookie(
        sessionCookie,
        true
      );

    if (!decodedClaims.uid) {
      return null;
    }

    const userDoc = await db
      .collection("users")
      .doc(decodedClaims.uid)
      .get();

    if (!userDoc.exists) {
      return null;
    }

    const data = userDoc.data();

    if (!data) {
      return null;
    }

    return {
      id: userDoc.id,

      userId: decodedClaims.uid,

      name:
        typeof data.name === "string" &&
        data.name.trim()
          ? data.name
          : "Candidate",

      email:
        decodedClaims.email ??
        (typeof data.email === "string"
          ? data.email
          : ""),

      profileURL:
        typeof data.profileURL === "string" &&
        data.profileURL
          ? data.profileURL
          : "/profile.svg",

      profileImage:
        typeof data.profileImage === "string" &&
        data.profileImage
          ? data.profileImage
          : "/profile.svg",
    };
  } catch {
    return null;
  }
}

// Check whether a valid user session exists.
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser();

  return Boolean(user);
}
