import { createClient } from "@/lib/supabase/server";
import { SPANISH_ALPHABET, SYLLABLE_RULES } from "@/lib/phonicsSeed";
import type { AlphabetLetter, SyllableRule } from "@/types";

export async function getAlphabetLetters(): Promise<AlphabetLetter[]> {
  const supabase = createClient();

  if (!supabase) {
    return SPANISH_ALPHABET;
  }

  const { data, error } = await supabase
    .from("alphabet")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to load alphabet", error);
    return SPANISH_ALPHABET;
  }

  return data?.length ? (data as AlphabetLetter[]) : SPANISH_ALPHABET;
}

export async function getSyllableRules(): Promise<SyllableRule[]> {
  const supabase = createClient();

  if (!supabase) {
    return SYLLABLE_RULES;
  }

  const { data, error } = await supabase
    .from("syllable_rules")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to load syllable rules", error);
    return SYLLABLE_RULES;
  }

  return data?.length ? (data as SyllableRule[]) : SYLLABLE_RULES;
}

export async function getPracticeStats() {
  const supabase = createClient();

  if (!supabase) {
    return {
      masteredLetters: 0,
      totalLetters: SPANISH_ALPHABET.length,
      completedRecords: 0,
    };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      masteredLetters: 0,
      totalLetters: SPANISH_ALPHABET.length,
      completedRecords: 0,
    };
  }

  const { data, error, count } = await supabase
    .from("practice_records")
    .select("question_id,is_correct", { count: "exact" })
    .eq("user_id", user.id)
    .eq("is_correct", true);

  if (error) {
    console.error("Failed to load practice stats", error);
    return {
      masteredLetters: 0,
      totalLetters: SPANISH_ALPHABET.length,
      completedRecords: 0,
    };
  }

  return {
    masteredLetters: new Set((data ?? []).map((record) => record.question_id)).size,
    totalLetters: SPANISH_ALPHABET.length,
    completedRecords: count ?? 0,
  };
}
