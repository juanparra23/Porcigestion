export type AccessState =
  "loading" | "configuration" | "signin" | "error" | "onboarding" | "workspace";

export function getAccessState(input: {
  ready: boolean;
  configured: boolean;
  token: string | null;
  loaded: boolean;
  error: string;
  hasFarm: boolean;
}): AccessState {
  if (!input.ready) return "loading";
  if (!input.configured) return "configuration";
  if (!input.token) return "signin";
  if (input.error && !input.hasFarm) return "error";
  if (!input.loaded) return input.error ? "error" : "loading";
  return input.hasFarm ? "workspace" : "onboarding";
}
