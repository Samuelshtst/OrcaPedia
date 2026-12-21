import { handleGetPaymentContext } from "@/modules/payment_processing_verification/api/payments";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handleGetPaymentContext(req);
}
