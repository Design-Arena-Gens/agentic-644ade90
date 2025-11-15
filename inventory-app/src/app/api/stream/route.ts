import { NextResponse } from "next/server";

import { nextInventorySnapshot, resetInventoryStream } from "@/lib/inventory";

export async function GET(request: Request) {
  resetInventoryStream();

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`),
        );
      };

      const heartbeat = () =>
        controller.enqueue(encoder.encode(`event: heartbeat\ndata: ping\n\n`));

      send(nextInventorySnapshot());
      const heartbeatTimer = setInterval(heartbeat, 15000);
      const pushTimer = setInterval(() => {
        send(nextInventorySnapshot());
      }, 5500);

      const cleanup = () => {
        clearInterval(pushTimer);
        clearInterval(heartbeatTimer);
        request.signal.removeEventListener("abort", abortHandler);
        controller.close();
      };

      const abortHandler = () => {
        cleanup();
      };

      request.signal.addEventListener("abort", abortHandler);
    },
    cancel() {
      resetInventoryStream();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
