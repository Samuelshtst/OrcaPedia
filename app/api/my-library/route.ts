import {
  handleFulfillContentPurchase,
  handleGetMyLibrary,
} from "@/modules/premium_content_purchase/api/purchases";

export const dynamic = "force-dynamic";

export const GET = handleGetMyLibrary;
export const POST = handleFulfillContentPurchase;
