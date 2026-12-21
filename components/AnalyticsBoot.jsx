"use client";

import { useEffect } from "react";
import { supabase } from "../lib/supabase";
import { captureFirstTouch } from "../lib/firstTouch";
import { installCwsClickListener, resolvePlanStatus } from "../lib/cwsClick";
import { persistAcquisition } from "../lib/persistAcquisition";

export default function AnalyticsBoot() {
  useEffect(() => {
    captureFirstTouch();
    installCwsClickListener();
    resolvePlanStatus(supabase);
    persistAcquisition(supabase);

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      resolvePlanStatus(supabase);
      if (session?.user) persistAcquisition(supabase);
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

  return null;
}
