import { expect, test } from "bun:test";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { Client, credentials, status } from "@grpc/grpc-js";
import { ChatClient } from "../src/chat";
import { session } from "./fixture";

test("native gRPC text checks the head and stops after a missing acknowledgment", async () => {
  // Run the fixture on Node to exercise Bun's client against a separate HTTP/2 implementation.
  const fixture = await Bun.build({
    entrypoints: [fileURLToPath(new URL("grpc-fixture.ts", import.meta.url))],
    format: "esm",
    target: "node",
    packages: "external",
  });
  const script = await fixture.outputs[0]?.text();
  if (!script) throw new Error("Could not build gRPC fixture");
  const server = Bun.spawn(["node", "--input-type=module", "-e", script], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    stdout: "pipe",
    stderr: "inherit",
  });
  const output = server.stdout.getReader();
  let client: ChatClient | undefined;
  try {
    const ports = JSON.parse(new TextDecoder().decode((await output.read()).value).trim()) as [
      number,
      number,
    ];
    client = new ChatClient(
      session.device,
      () => session.auth,
      () => {},
      async (peer) => {
        expect(["peer", "frozen"]).toContain(peer);
      },
      (host) => {
        const presence = host.startsWith("presence.");
        expect(host).toBe(presence ? "presence.hingeprod.net:50051" : "chat.hingeprod.net:443");
        return new Client(
          `127.0.0.1:${ports[host.startsWith("presence.") ? 1 : 0]}`,
          credentials.createInsecure(),
          {
            "grpc.enable_retries": 0,
            "grpc.use_local_subchannel_pool": 1,
          },
        );
      },
      { chatPort: 443, presencePort: 50051 },
    );
    const message = {
      conversationId: "conversation",
      subjectId: "peer",
      expectedHeadId: "last",
      quotedMessageId: "last",
      text: "Fixture reply",
      dedupId: "request1",
      confirm: true,
      signal: AbortSignal.timeout(2500),
    } as const;
    const create = { subjectId: "peer", confirm: true, signal: message.signal } as const;
    expect((await client.createConversation(create)).kind).toBe("created");
    expect((await client.createConversation(create)).kind).toBe("existing");
    await expect(
      client.sendText({ ...message, subjectId: "frozen", conversationId: "frozen_chat" }),
    ).rejects.toThrow("frozen");
    await expect(
      client.sendText({ ...message, quotedMessageId: "reaction_event" }),
    ).rejects.toThrow("Quote target");
    await expect(client.markRead({ ...message, messageId: "unshown" })).rejects.toThrow(
      "displayed message",
    );
    await client.markRead({ ...message, messageId: "last" });
    await client.react({ ...message, messageId: "last", emoji: "👍" });
    expect(await client.withTyping(message, async (signal) => signal.aborted)).toBe(false);
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const stream = client.subscribe(controller.signal);
      await once(stream, "data");
      const ended = new Promise<number>((resolve) =>
        stream.once("status", (result) => resolve(result.code)),
      );
      controller.abort();
      expect(await ended).toBe(status.CANCELLED);
    }
    await expect(client.sendText({ ...message, expectedHeadId: "outdated" })).rejects.toThrow(
      "head",
    );
    expect((await client.sendText(message)).messageId).toBe("server_ack");
    await expect(client.sendText(message)).rejects.toThrow("already attempted");
    await expect(client.sendText({ ...message, dedupId: "uncertain" })).rejects.toThrow(
      "did not acknowledge",
    );
    await expect(
      client.listMessages({
        conversationId: "conversation",
        subjectId: "peer",
      }),
    ).rejects.toThrow("closed");
  } finally {
    client?.close();
    server.kill();
    await server.exited;
    output.releaseLock();
  }
});
