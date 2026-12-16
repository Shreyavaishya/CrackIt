import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV = "test";
process.env.FIREBASE_PROJECT_ID = "demo-crackit";
process.env.GCLOUD_PROJECT = "demo-crackit";
process.env.GOOGLE_CLOUD_PROJECT = "demo-crackit";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

const { initializeApp, deleteApp } =
  await import("firebase-admin/app");

const { getAuth } =
  await import("firebase-admin/auth");

const { getFirestore } =
  await import("firebase-admin/firestore");

const app = initializeApp({
  projectId: "demo-crackit",
});

const auth = getAuth(app);
const db = getFirestore(app);

const cookieJar = new Map();

const cookieStore = {
  get(name) {
    return cookieJar.get(name);
  },

  set(name, value, options) {
    cookieJar.set(name, {
      name,
      value,
      options,
    });
  },

  delete(name) {
    cookieJar.delete(name);
  },
};

const bridgeKey = Symbol.for("crackit-auth-integration");

globalThis[bridgeKey] = {
  auth,
  db,
  cookieStore,
};

const moduleURL = source =>
  `data:text/javascript,${encodeURIComponent(source)}`;

const root = new URL("../../", import.meta.url);

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return {
        url: moduleURL("export {};"),
        shortCircuit: true,
      };
    }

    if (specifier === "@/firebase/admin") {
      return {
        url: moduleURL(`
          const bridge =
            globalThis[Symbol.for("crackit-auth-integration")];

          export const auth = bridge.auth;
          export const db = bridge.db;
        `),
        shortCircuit: true,
      };
    }

    if (specifier === "next/headers") {
      return {
        url: moduleURL(`
          export async function cookies() {
            return globalThis[
              Symbol.for("crackit-auth-integration")
            ].cookieStore;
          }
        `),
        shortCircuit: true,
      };
    }

    if (specifier.startsWith("@/")) {
      const relative = specifier.slice(2);

      for (const suffix of ["", ".ts", "/index.ts"]) {
        const target = new URL(relative + suffix, root);

        if (
          existsSync(fileURLToPath(target)) &&
          target.pathname.endsWith(".ts")
        ) {
          return nextResolve(target.href, context);
        }
      }
    }

    return nextResolve(specifier, context);
  },
});

test("Authentication emulator integration", {
  timeout: 120000,
}, async t => {
  const {
    signUp,
    signIn,
    signOut,
    getCurrentUser,
    isAuthenticated,
  } = await import("../../lib/actions/auth.action.ts");

  const {
    getAccountDeletionRef,
  } = await import("../../lib/account-deletion.ts");

  const {
    assertAccountWritable,
  } = await import("../../lib/account-guard.ts");

  const email = `integration-${randomUUID()}@example.test`;

  let uid;

  t.after(async () => {
    try {
      if (uid) {
        await db.collection("users").doc(uid).delete();
        await getAccountDeletionRef(uid).delete();
        await auth.deleteUser(uid);
      }
    } finally {
      hooks.deregister();
      delete globalThis[bridgeKey];
      await deleteApp(app);
    }
  });

  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password: "CrackItIntegrationTest123!",
        returnSecureToken: true,
      }),
      signal: AbortSignal.timeout(10000),
    }
  );

  assert.equal(response.ok, true);

  const credentials = await response.json();

  uid = credentials.localId;

  const idToken = credentials.idToken;
  const userRef = db.collection("users").doc(uid);

  const signup = {
    uid,
    email,
    name: "Integration Candidate",
    idToken,
  };

  await t.test("Unauthenticated session is rejected", async () => {
    assert.equal(await getCurrentUser(), null);
    assert.equal(await isAuthenticated(), false);
  });

  await t.test("Sign-in without profile is rejected", async () => {
    assert.equal(
      (await signIn({ email, idToken })).success,
      false
    );
  });

  await t.test("Mismatched UID is rejected", async () => {
    assert.equal(
      (await signUp({
        ...signup,
        uid: "incorrect-user",
      })).success,
      false
    );
  });

  await t.test("Mismatched email is rejected", async () => {
    assert.equal(
      (await signUp({
        ...signup,
        email: "incorrect@example.test",
      })).success,
      false
    );
  });

  await t.test("Verified signup creates profile", async () => {
    assert.equal((await signUp(signup)).success, true);

    const profile = await userRef.get();

    assert.equal(profile.exists, true);
    assert.equal(profile.data().email, email);
    assert.equal(profile.data().userId, uid);
  });

  await t.test("Repeated signup preserves existing profile", async () => {
    await userRef.update({ historyVersion: 4 });

    assert.equal((await signUp({
      ...signup,
      name: "Different Name",
    })).success, true);

    const profile = (await userRef.get()).data();

    assert.equal(profile.name, "Integration Candidate");
    assert.equal(profile.historyVersion, 4);
  });

  await t.test("Invalid token is rejected", async () => {
    assert.equal(
      (await signIn({
        email,
        idToken: "invalid-token",
      })).success,
      false
    );
  });

  await t.test("Valid sign-in creates session cookie", async () => {
    assert.equal(
      (await signIn({ email, idToken })).success,
      true
    );

    const session = cookieJar.get("session");

    assert.ok(session?.value);
    assert.equal(session.options.httpOnly, true);
    assert.equal(session.options.sameSite, "lax");
    assert.equal(session.options.path, "/");
    assert.equal(session.options.maxAge, 604800);

    assert.equal((await getCurrentUser())?.id, uid);
    assert.equal(await isAuthenticated(), true);
  });

  await t.test("Account guard checks history version", async () => {
    const version = await db.runTransaction(tx =>
      assertAccountWritable(tx, uid, 4)
    );

    assert.equal(version, 4);

    await assert.rejects(
      db.runTransaction(tx =>
        assertAccountWritable(tx, uid, 3)
      )
    );
  });

  await t.test("Deleting profile blocks existing session", async () => {
    await userRef.update({ deletionStatus: "deleting" });

    try {
      assert.equal(await getCurrentUser(), null);
    } finally {
      await userRef.update({ deletionStatus: null });
    }
  });

  await t.test("Deletion marker blocks account access", async () => {
    const marker = getAccountDeletionRef(uid);

    await marker.set({
      userId: uid,
      status: "deleting",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    try {
      assert.equal(await getCurrentUser(), null);

      assert.equal(
        (await signIn({ email, idToken })).success,
        false
      );

      assert.equal(
        (await signUp(signup)).success,
        false
      );

      await assert.rejects(
        db.runTransaction(tx =>
          assertAccountWritable(tx, uid)
        )
      );
    } finally {
      await marker.delete();
    }
  });

  await t.test("Firestore direct client access is denied", async t => {
    const base =
      "http://127.0.0.1:8080/v1/projects/demo-crackit/databases/(default)/documents";

    const collections = [
      "users",
      "interviews",
      "feedback",
      "interviewAttempts",
    ];

    for (const collection of collections) {
      const fixture = db.collection(collection).doc();
      const newDocument = db.collection(collection).doc();

      await fixture.set({
        userId: uid,
        integrationTest: true,
      });

      try {
        for (const authenticated of [false, true]) {
          const caller = authenticated
            ? "authenticated"
            : "anonymous";

          await t.test(`${caller}: ${collection} access denied`, async () => {
            const headers = {
              "Content-Type": "application/json",
              ...(authenticated
                ? { Authorization: `Bearer ${idToken}` }
                : {}),
            };

            const body = JSON.stringify({
              fields: {
                integrationTest: {
                  booleanValue: true,
                },
              },
            });

            const operations = [
              {
                method: "GET",
                path: `${collection}/${fixture.id}`,
              },
              {
                method: "GET",
                path: collection,
              },
              {
                method: "PATCH",
                path: `${collection}/${fixture.id}`,
                body,
              },
              {
                method: "PATCH",
                path: `${collection}/${newDocument.id}`,
                body,
              },
              {
                method: "DELETE",
                path: `${collection}/${fixture.id}`,
              },
            ];

            for (const operation of operations) {
              const response = await fetch(
                `${base}/${operation.path}`,
                {
                  method: operation.method,
                  headers,
                  body: operation.body,
                  signal: AbortSignal.timeout(10000),
                }
              );

              assert.equal(
                response.status,
                403,
                `${caller}: ${operation.method} ${collection} must be denied`
              );
            }
          });
        }
      } finally {
        await fixture.delete();
        await newDocument.delete();
      }
    }
  });

  await t.test("Sign-out removes session", async () => {
    await signOut();

    assert.equal(cookieJar.has("session"), false);
    assert.equal(await getCurrentUser(), null);
  });
});
