export const TUTOR_PROMPT_STORAGE_KEY = "skemakita_tutor_prompt";

export function buildMistakeTutorPrompt(params: {
  questionText: string;
  correctAnswer: string;
  userAnswer?: string | null;
}): string {
  const userAns = params.userAnswer
    ? params.userAnswer
    : "tidak dijawab";
  return `Bantu jelaskan dengan bahasa sederhana kenapa jawaban soal ini adalah ${params.correctAnswer}, bukan ${userAns}:\n\n${params.questionText}`;
}
