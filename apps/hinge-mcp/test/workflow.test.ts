import { expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HingeClient, type Message, type SendTextInput } from "hinge-sdk";
import { connection, session } from "../../../packages/hinge-sdk/test/fixture";
import { Account } from "../src/account";
import { SendStore } from "../src/store";

const signal = new AbortController().signal;
const key = { profile_id: "peer", conversation_id: "chat" };
const owner = session.auth.identityId;
const message: Message = {
  $typeName: "chat.v1.Message",
  id: "head",
  createdBy: key.profile_id,
  conversationId: key.conversation_id,
  createdAt: 3n,
  updatedAt: 3n,
  content: {
    case: "text",
    value: { $typeName: "chat.v1.TextContent", text: "Fixture question" },
  },
  metadata: {},
};

function fixture() {
  const path = mkdtempSync(join(tmpdir(), "hinge-ts-workflow-"));
  const store = new SendStore(path, owner);
  const environment = {
    time: 50_000,
    failAt: Number.POSITIVE_INFINITY,
    hasMore: false,
    hasConversation: true,
    messages: [message],
    submissions: [] as SendTextInput[],
  };
  const client: ConstructorParameters<typeof Account>[1] = async () => {
    const native = new HingeClient({
      session,
      fetch: async (input) => {
        const pathname = new URL(String(input)).pathname;
        expect(pathname).toBe(`/connection/subject/${key.profile_id}`);
        return connection(key.profile_id);
      },
    });
    return {
      read: native.read.bind(native),
      write: native.write.bind(native),
      snapshot: native.snapshot.bind(native),
      close: () => native.close(),
      chat: {
        listConversations: native.chat.listConversations.bind(native.chat),
        findConversation: async () =>
          environment.hasConversation
            ? {
                $typeName: "chat.v1.Conversation",
                conversationId: key.conversation_id,
                memberIds: [owner, key.profile_id],
                read: false,
                lastActivity: 3n,
              }
            : undefined,
        listMessages: async ({ beforeTimestamp }) => ({
          $typeName: "chat.v1.ListMessagesResponse",
          messages: beforeTimestamp ? [{ ...message, id: "earlier" }] : environment.messages,
          hasMore: environment.hasMore,
        }),
        sendText: async (input) => {
          environment.submissions.push(input);
          const sequence = environment.submissions.length;
          if (sequence === environment.failAt) throw new Error("lost fixture acknowledgment");
          return {
            $typeName: "chat.v1.SendMessageResponse",
            messageId: `ack_${sequence}`,
            createdAt: BigInt(sequence + 3),
          };
        },
      },
    };
  };
  const account = new Account(
    owner,
    client,
    () => store,
    () => environment.time,
  );
  const context = async () => {
    const { context_id } = await account.context(key, undefined, signal);
    if (!context_id) throw new Error("Missing fixture context");
    return context_id;
  };
  return {
    path,
    store,
    client,
    environment,
    account,
    context,
    close: () => {
      account.close();
      store.close();
      rmSync(path, { force: true, recursive: true });
    },
  };
}

const bubbles = [{ text: " Exact first message ", quote_id: "head" }, { text: "Second message" }];

test("a hidden match can be read by profile ID before and after its chat exists", async () => {
  const f = fixture();
  const selection = { profile_id: key.profile_id };
  try {
    f.environment.hasConversation = false;
    expect(await f.account.context(selection, undefined, signal)).toMatchObject({
      status: "no_chat",
      hidden: true,
      context_id: null,
      conversation_id: null,
    });
    f.environment.hasConversation = true;
    const [current, older] = await Promise.all([
      f.account.context(selection, undefined, signal),
      f.account.context(selection, { timestamp: "4", message_id: "head" }, signal),
    ]);
    expect(current).toMatchObject({
      status: "active",
      hidden: true,
      conversation_id: key.conversation_id,
    });
    expect(current.context_id).toBeString();
    expect(older).toMatchObject({ context_id: null, messages: [{ id: "earlier" }] });
    expect(f.environment.submissions).toHaveLength(0);
  } finally {
    f.close();
  }
});

test("explicit send dispatches exact bubbles with durable native IDs and returns recorded retries", async () => {
  const f = fixture();
  try {
    const context = await f.context();
    expect(f.environment.submissions).toHaveLength(0);
    const result = await f.account.sendMessage(context, bubbles, undefined, signal);
    await expect(
      f.account.sendMessage(context, [{ text: "Changed wording" }], undefined, signal),
    ).rejects.toThrow("different message");
    expect(result.status).toBe("sent");
    expect(result.acknowledgments.map((ack) => ack.message_id)).toEqual(["ack_1", "ack_2"]);
    const [first, second] = f.environment.submissions;
    expect(first).toMatchObject({
      subjectId: key.profile_id,
      conversationId: key.conversation_id,
      text: " Exact first message ",
      quotedMessageId: "head",
      expectedHeadId: "head",
      dedupId: result.request_ids[0]?.toUpperCase(),
    });
    expect(second).toMatchObject({ text: "Second message", expectedHeadId: "ack_1" });
    expect(second?.quotedMessageId).toBeUndefined();

    const reopened = new SendStore(f.path, owner);
    try {
      const app = new Account(
        owner,
        async () => {
          throw new Error("No provider call expected");
        },
        () => reopened,
      );
      expect((await app.sendMessage(context, bubbles, undefined, signal)).status).toBe("sent");
      expect(f.environment.submissions).toHaveLength(2);
    } finally {
      reopened.close();
    }
  } finally {
    f.close();
  }
});

test("older pages do not provide a send context, and an edited head stales a send", async () => {
  const f = fixture();
  try {
    f.environment.hasMore = true;
    const head = await f.account.context(key, undefined, signal);
    expect(head.next_before).toEqual({ timestamp: "3", message_id: "head" });
    const older = await f.account.context(key, head.next_before ?? undefined, signal);
    expect(older.context_id).toBeNull();
    await expect(
      f.account.sendMessage(
        head.context_id ?? "",
        [{ text: "Reply", quote_id: "earlier" }],
        undefined,
        signal,
      ),
    ).rejects.toThrow("quote target");

    const context = await f.context();
    if (message.content.case !== "text") throw new Error("Expected text fixture");
    f.environment.messages = [
      {
        ...message,
        content: { case: "text", value: { ...message.content.value, text: "Edited question" } },
      },
    ];
    expect((await f.account.sendMessage(context, bubbles, undefined, signal)).status).toBe("stale");
    expect(f.environment.submissions).toHaveLength(0);
  } finally {
    f.close();
  }
});

test("a partial send blocks later dispatches and an uncertain turn cannot replay after restart", async () => {
  const f = fixture();
  try {
    const staged = await f.context();
    f.environment.failAt = 2;
    const result = await f.account.sendMessage(staged, bubbles, undefined, signal);
    expect(result.status).toBe("attention");
    expect(result.acknowledgments).toHaveLength(1);

    const reopened = new SendStore(f.path, owner);
    try {
      const app = new Account(
        owner,
        f.client,
        () => reopened,
        () => f.environment.time,
      );
      expect((await app.sendMessage(staged, bubbles, undefined, signal)).status).toBe("attention");
      const duplicate = await app.context(key, undefined, signal);
      if (!duplicate.context_id) throw new Error("Missing fixture context");
      await expect(
        app.sendMessage(duplicate.context_id, bubbles, undefined, signal),
      ).rejects.toThrow("reconciliation");
      reopened.reconcile(staged);
      await expect(
        app.sendMessage(duplicate.context_id, bubbles, undefined, signal),
      ).rejects.toThrow("recorded attempt");
      expect(f.environment.submissions).toHaveLength(2);
    } finally {
      reopened.close();
    }
  } finally {
    f.close();
  }
});

test("the journal binds the owner and serializes independent writers", async () => {
  const f = fixture();
  try {
    const intent = {
      ...key,
      head_id: "head",
      source: "0".repeat(64),
      bubbles,
      quote_previews: ["Fixture question", null],
    };
    const prepared = f.store.stage(randomUUID(), intent, 200_000);
    const next = f.store.stage(randomUUID(), { ...intent, profile_id: "other" }, 200_000);
    expect(() => new SendStore(f.path, "another_account")).toThrow("another account");
    const second = new SendStore(f.path, owner);
    try {
      f.store.claim(prepared.id, f.environment.time);
      expect(() => second.claim(next.id, f.environment.time)).toThrow("reconciliation");
      expect(() => second.reconcile(prepared.id)).toThrow("interrupted");
      f.store.attention(prepared.id, "fixture outcome", f.environment.time);
      second.reconcile(prepared.id);
      expect(() => second.claim(next.id, f.environment.time)).toThrow("60 seconds");
      expect(second.claim(next.id, f.environment.time + 60_000).status).toBe("sending");
    } finally {
      second.close();
    }
  } finally {
    f.close();
  }
});
