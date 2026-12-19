import { handleSimulateProviderEvent } from "@/modules/payment_processing_verification/api/payments";

export async function POST(req: Request) {
  return handleSimulateProviderEvent(req);
}
