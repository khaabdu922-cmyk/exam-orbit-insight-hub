import { createFileRoute, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // Local session read: no network round-trip on every tab switch; server code still verifies the token.
    const { data } = await supabase.auth.getSession();
    // Open access (owner's choice): visitors get a background anonymous session that the database makes admin.
    if (!data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
    }
  },
  component: () => <Outlet />,
});
