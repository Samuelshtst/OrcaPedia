import { NextRequest } from "next/server";
import {
  handleAdminCreateMapping,
  handleAdminListMappings,
} from "@/modules/product_aperd_availability_mapping/api/aperd-availability";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminListMappings(request);
}

export async function POST(request: NextRequest) {
  return handleAdminCreateMapping(request);
}
