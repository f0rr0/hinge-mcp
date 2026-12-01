import { expect, test } from "bun:test";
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
  const native = new HingeClient({
    session,
    fetch: async (input) => {
      const pathname = new URL(String(input)).pathname;
      expect(pathname).toBe(`/connection/subject/${key.profile_id}`);
      return connection(key.profile_id);
    },
  });
  const environment = {
    time: 50_000,
    failAt: Number.POSITIVE_INFINITY,
    hasMore: false,
    messages: [message],
    submissions: [] as SendTextInput[],
  };
  const client: ConstructorParameters<typeof Account>[1] = async () => ({
    read: native.read.bind(native),
    close: () => native.close(),
    chat: {
      listConversations: native.chat.listConversations.bind(native.chat),
      findConversation: async () => ({
        $typeName: "chat.v1.Conversation",
        conversationId: key.conversation_id,
        memberIds: [owner, key.profile_id],
        read: false,
        lastActivity: 3n,
      }),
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
  });
  const account = new Account(
    owner,
    client,
    () => store,
    () => environment.time,
  );
  const draft = async () => {
    const { context_id } = await account.context(key, undefined, signal);
    if (!context_id) throw new Error("Missing fixture context");
    return account.prepare(context_id, [
      { text: " Exact first message ", quote_id: "head" },
      { text: "Second message" },
    ]);
  };
  return {
    path,
    store,
    client,
    environment,
    account,
    draft,
    close: () => {
      account.close();
      store.close();
      rmSync(path, { force: true, recursive: true });
    },
  };
}

test("only exact approved bubbles are dispatched, in order, with durable native IDs", async () => {
  const f = fixture();
  try {
    const prepared = await f.draft();
    await expect(f.account.send(prepared.id, signal)).rejects.toThrow("terminal-approved");
    expect(f.environment.submissions).toHaveLength(0);
    expect(f.store.queue(f.environment.time)).toHaveLength(0);
    f.store.approve(prepared.id, f.environment.time);
    expect(f.store.queue(f.environment.time)).toHaveLength(1);
    const result = await f.account.send(prepared.id, signal);
    expect(result.status).toBe("sent");
    expect(result.acknowledgments.map((ack) => ack.message_id)).toEqual(["ack_1", "ack_2"]);
    const [first, second] = f.environment.submissions;
    expect(first).toMatchObject({
      subjectId: key.profile_id,
      conversationId: key.conversation_id,
      text: " Exact first message ",
      quotedMessageId: "head",
      expectedHeadId: "head",
      dedupId: prepared.request_ids[0]?.toUpperCase(),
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
      expect((await app.send(prepared.id, signal)).status).toBe("sent");
      expect(f.environment.submissions).toHaveLength(2);
    } finally {
      reopened.close();
    }
  } finally {
    f.close();
  }
});

test("older pages cannot authorize drafts, and an edited head stales an approval", async () => {
  const f = fixture();
  try {
    f.environment.hasMore = true;
    const head = await f.account.context(key, undefined, signal);
    expect(head.next_before).toEqual({ timestamp: "3", message_id: "head" });
    const older = await f.account.context(key, head.next_before ?? undefined, signal);
    expect(older.context_id).toBeNull();
    expect(() =>
      f.account.prepare(head.context_id ?? "", [{ text: "Reply", quote_id: "earlier" }]),
    ).toThrow("quote target");

    const draft = await f.draft();
    f.store.approve(draft.id, f.environment.time);
    if (message.content.case !== "text") throw new Error("Expected text fixture");
    f.environment.messages = [
      {
        ...message,
        content: { case: "text", value: { ...message.content.value, text: "Edited question" } },
      },
    ];
    expect((await f.account.send(draft.id, signal)).status).toBe("stale");
    expect(f.environment.submissions).toHaveLength(0);
  } finally {
    f.close();
  }
});

test("a partial send blocks later dispatches and an uncertain turn cannot replay after restart", async () => {
  const f = fixture();
  try {
    const staged = await f.draft();
    const duplicate = await f.draft();
    f.store.approve(staged.id, f.environment.time);
    f.store.approve(duplicate.id, f.environment.time);
    f.environment.failAt = 2;
    const result = await f.account.send(staged.id, signal);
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
      expect((await app.send(staged.id, signal)).status).toBe("attention");
      await expect(app.send(duplicate.id, signal)).rejects.toThrow("reconciliation");
      reopened.reconcile(staged.id);
      await expect(app.send(duplicate.id, signal)).rejects.toThrow("recorded attempt");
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
    const prepared = await f.draft();
    const next = f.store.prepare({ ...prepared.intent, profile_id: "other" }, 200_000);
    expect(() => new SendStore(f.path, "another_account")).toThrow("another account");
    const second = new SendStore(f.path, owner);
    try {
      second.approve(prepared.id, f.environment.time);
      second.approve(next.id, f.environment.time);
      f.store.claim(prepared.id, f.environment.time);
      expect(() => second.claim(next.id, f.environment.time)).toThrow("reconciliation");
      expect(() => second.cancel(prepared.id)).toThrow("cancellable");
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
