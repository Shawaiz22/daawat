import { Suspense } from "react";
import Link from "next/link";
import { auth, signIn, signOut } from "@/auth";

async function AuthSection() {
  let session = null;
  let authError: string | null = null;

  try {
    session = await auth();
  } catch (err) {
    authError =
      err instanceof Error ? err.message : "Auth configuration is incomplete.";
  }

  if (authError) {
    return (
      <div className="w-full rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Sign-in is not configured yet.</p>
        <p className="mt-1 text-amber-800">
          Add <code className="font-mono text-xs">MONGODB_URI</code>,{" "}
          <code className="font-mono text-xs">AUTH_SECRET</code>,{" "}
          <code className="font-mono text-xs">AUTH_GOOGLE_ID</code>, and{" "}
          <code className="font-mono text-xs">AUTH_GOOGLE_SECRET</code> to
          enable Google sign-in.
        </p>
      </div>
    );
  }

  if (session?.user) {
    return (
      <div className="w-full rounded-2xl border border-emerald-900/15 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name || "Profile"}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover ring-2 ring-amber-400/50"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-900 text-base font-semibold text-amber-50">
              {(session.user.name || session.user.email || "G")[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-emerald-950">
              {session.user.name || "Signed in"}
            </p>
            {session.user.email ? (
              <p className="truncate text-sm text-emerald-900/70">
                {session.user.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <Link
            href="/parties"
            className="flex w-full items-center justify-center rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-amber-50 transition hover:bg-emerald-800"
          >
            My parties
          </Link>
          <Link
            href="/parties/new"
            className="flex w-full items-center justify-center rounded-xl border border-emerald-900/20 bg-emerald-50/70 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-100/70"
          >
            Host a party
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl px-4 py-2 text-xs font-medium text-emerald-900/70 transition hover:bg-emerald-950/5 hover:text-emerald-950"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form
      className="w-full"
      action={async () => {
        "use server";
        await signIn("google", { redirectTo: "/" });
      }}
    >
      <button
        type="submit"
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-emerald-900 px-5 py-3.5 text-base font-semibold text-amber-50 shadow-sm transition hover:bg-emerald-800 active:scale-[0.99]"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
        Sign in with Google
      </button>
    </form>
  );
}

function AuthFallback() {
  return (
    <div className="h-14 w-full animate-pulse rounded-2xl bg-emerald-900/10" />
  );
}

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-[#fbf7ef] px-5 py-12 text-emerald-950">
      <main className="flex w-full max-w-sm flex-col items-center text-center">
        <span className="inline-flex items-center rounded-full border border-amber-600/25 bg-amber-100/70 px-3 py-1 text-xs font-medium tracking-wide text-amber-900">
          Private Gatherings
        </span>

        <h1 className="mt-4 text-4xl font-bold tracking-tight text-emerald-950">
          Daawat
        </h1>

        <p className="mt-3 text-base leading-relaxed text-emerald-900/80">
          Host a private party, invite guests with a WhatsApp link, check them
          in with a QR pass, and keep the photos.
        </p>

        <div className="mt-8 w-full">
          <Suspense fallback={<AuthFallback />}>
            <AuthSection />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
