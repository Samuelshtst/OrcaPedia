import { handleSubmitQuiz } from "@/modules/learning_progress_assessment/api/progress-assessment";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  return handleSubmitQuiz(req, slug);
}
