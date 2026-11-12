"use client";

import { useActionState, useEffect, useState } from "react";
import { createProfile, deleteProfile, selectProfile } from "@/app/actions/profile";
import { AVATAR_COLORS } from "@/lib/media";

type Profile = {
  id: string;
  name: string;
  avatarColor: string;
  isKids: boolean;
};

export default function ProfileGrid({ profiles }: { profiles: Profile[] }) {
  const [manageMode, setManageMode] = useState(false);
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col items-center">
      <h1 className="mb-10 text-3xl font-semibold sm:text-4xl">
        {manageMode ? "Manage Profiles" : "Who's watching?"}
      </h1>

      <div className="flex flex-wrap items-center justify-center gap-6">
        {profiles.map((profile) => (
          <ProfileTile key={profile.id} profile={profile} manageMode={manageMode} />
        ))}

        {profiles.length < 5 && !adding && (
          <button
            onClick={() => setAdding(true)}
            className="flex flex-col items-center gap-3 text-muted transition hover:text-foreground"
          >
            <div className="flex h-24 w-24 items-center justify-center rounded-md border-2 border-dashed border-border text-4xl sm:h-32 sm:w-32">
              +
            </div>
            <span className="text-sm">Add Profile</span>
          </button>
        )}
      </div>

      {adding && <AddProfileForm onDone={() => setAdding(false)} />}

      <button
        onClick={() => setManageMode((v) => !v)}
        className="mt-12 rounded-md border border-border px-6 py-2 text-sm tracking-wide text-muted transition hover:border-foreground hover:text-foreground"
      >
        {manageMode ? "Done" : "Manage Profiles"}
      </button>
    </div>
  );
}

function ProfileTile({
  profile,
  manageMode,
}: {
  profile: Profile;
  manageMode: boolean;
}) {
  if (manageMode) {
    return (
      <form action={deleteProfile} className="flex flex-col items-center gap-3">
        <input type="hidden" name="profileId" value={profile.id} />
        <button
          type="submit"
          className="group relative flex h-24 w-24 items-center justify-center rounded-md text-3xl font-semibold text-white sm:h-32 sm:w-32"
          style={{ backgroundColor: profile.avatarColor }}
        >
          <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/60 text-sm opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            Remove
          </span>
          {profile.name.charAt(0).toUpperCase()}
        </button>
        <span className="text-sm text-muted">{profile.name}</span>
      </form>
    );
  }

  return (
    <form action={selectProfile} className="flex flex-col items-center gap-3">
      <input type="hidden" name="profileId" value={profile.id} />
      <button
        type="submit"
        className="flex h-24 w-24 items-center justify-center rounded-md text-3xl font-semibold text-white transition hover:ring-4 hover:ring-foreground sm:h-32 sm:w-32"
        style={{ backgroundColor: profile.avatarColor }}
      >
        {profile.name.charAt(0).toUpperCase()}
      </button>
      <span className="text-sm text-muted">
        {profile.name}
        {profile.isKids ? " (Kids)" : ""}
      </span>
    </form>
  );
}

function AddProfileForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState(createProfile, undefined);
  const [color, setColor] = useState(AVATAR_COLORS[0]);

  useEffect(() => {
    if (state && "success" in state && state.success) {
      onDone();
    }
  }, [state, onDone]);

  return (
    <div className="mt-10 w-full max-w-sm rounded-lg border border-border bg-surface p-6">
      <form action={action} className="flex flex-col gap-4">
        <div>
          <input
            name="name"
            placeholder="Profile name"
            className="w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-accent sm:text-sm"
          />
          {state && "errors" in state && state.errors?.name && (
            <p className="mt-1 text-xs text-accent">{state.errors.name[0]}</p>
          )}
        </div>
        <input type="hidden" name="avatarColor" value={color} />
        <div className="flex flex-wrap gap-2">
          {AVATAR_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              className="h-8 w-8 rounded-full"
              style={{
                backgroundColor: c,
                outline: c === color ? "2px solid white" : "none",
                outlineOffset: 2,
              }}
              aria-label={`Choose color ${c}`}
            />
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="isKids" className="accent-accent" />
          Kids profile
        </label>
        {state?.message && <p className="text-xs text-accent">{state.message}</p>}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={pending}
            className="cv-gradient-bg flex-1 rounded-md py-2 text-sm font-semibold text-black disabled:opacity-60"
          >
            {pending ? "Creating…" : "Create"}
          </button>
          <button
            type="button"
            onClick={onDone}
            className="rounded-md border border-border px-4 py-2 text-sm text-muted"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
