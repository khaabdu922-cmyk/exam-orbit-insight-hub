import { createFileRoute, redirect } from "@tanstack/react-router";

// Sign-in is turned off; old links to /auth forward to the dashboard.
export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    throw redirect({ to: "/panel" });
  },
});
