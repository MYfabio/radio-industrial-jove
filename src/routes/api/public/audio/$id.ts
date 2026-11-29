import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/audio/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { serveMedia } = await import("@/lib/media.server");
        return serveMedia("audio", params.id, request);
      },
    },
  },
});
