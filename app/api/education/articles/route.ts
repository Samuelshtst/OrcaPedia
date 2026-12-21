import {
  handleCreateArticleDraft,
  handleListArticles,
} from "@/modules/education_article_management/api/articles";

export const dynamic = "force-dynamic";

export const GET = handleListArticles;
export const POST = handleCreateArticleDraft;
