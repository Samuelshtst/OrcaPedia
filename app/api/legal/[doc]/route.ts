import {
  handleGetLegalDocument,
  LEGAL_DOC_KEYS,
} from "@/shared/lib/legal-documents";

export const dynamic = "force-static";

export function generateStaticParams() {
  return LEGAL_DOC_KEYS.map((doc) => ({ doc }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ doc: string }> }
) {
  const { doc } = await context.params;
  return handleGetLegalDocument(doc);
}
