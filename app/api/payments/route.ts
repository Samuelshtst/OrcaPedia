import { handleGetPaymentContext } from "@/modules/payment_processing_verification/api/payments";

export async function GET(req: Request) {
  return handleGetPaymentContext(req);
}
