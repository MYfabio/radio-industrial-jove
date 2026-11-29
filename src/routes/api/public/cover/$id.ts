import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/cover/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { serveMedia } = await import("@/lib/media.server");
        return serveMedia("cover", params.id, request);
      },
    },
  },
});
