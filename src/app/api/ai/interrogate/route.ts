import {
  interrogateRequestSchema,
  runInterrogationStep,
} from "@/lib/ai/interrogation";
import { handleAiRoute } from "@/lib/api/route-helpers";

export async function POST(request: Request) {
  return handleAiRoute({
    request,
    routeKey: "interrogate",
    schema: interrogateRequestSchema,
    errorCode: "aiErrorInterrogate",
    execute: runInterrogationStep,
  });
}
