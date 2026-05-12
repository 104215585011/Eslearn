"use server";

import { createClient } from "@/lib/supabase/server";

export async function saveVocabulary(data: {
  unitId: string;
  pageNum: number;
  word: string;
  definition: string;
}) {
  const supabase = createClient();
  if (!supabase) throw new Error("Supabase not configured");

  const { error } = await supabase.from("vocabulary").insert({
    unit_id: data.unitId,
    page_num: data.pageNum,
    word: data.word,
    definition: data.definition,
  });

  if (error) throw error;
}
