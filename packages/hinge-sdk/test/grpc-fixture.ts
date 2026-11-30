import { strict as assert } from "node:assert";
import {
  create,
  type DescMessage,
  fromBinary,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import {
  Server,
  ServerCredentials,
  type ServerDuplexStream,
  type ServerUnaryCall,
  type ServerWritableStream,
  type sendUnaryData,
} from "@grpc/grpc-js";
import {
  type CreateConversationRequest,
  CreateConversationRequestSchema,
  type CreateConversationResponse,
  CreateConversationResponseSchema,
  type ListConversationsRequest,
  ListConversationsRequestSchema,
  type ListConversationsResponse,
  ListConversationsResponseSchema,
  type ListMessagesRequest,
  ListMessagesRequestSchema,
  type ListMessagesResponse,
  ListMessagesResponseSchema,
  type SendMessageRequest,
  SendMessageRequestSchema,
  type SendMessageResponse,
  SendMessageResponseSchema,
  type SubscribeRequest,
  SubscribeRequestSchema,
  type SubscribeResponse,
  SubscribeResponseSchema,
} from "../src/generated/proto/chat/v1/chat_pb";
import {
  type ConnectRequest,
  ConnectRequestSchema,
  type ConnectResponse,
  ConnectResponseSchema,
} from "../src/generated/proto/presence/v1/presence_pb";

function rpc<I extends DescMessage, R extends DescMessage>(
  path: string,
  input: I,
  output: R,
  stream = false,
) {
  return {
    path,
    requestStream: stream,
    responseStream: stream,
    requestSerialize: (value: MessageShape<I>) => Buffer.from(toBinary(input, value)),
    requestDeserialize: (value: Buffer) => fromBinary(input, value),
    responseSerialize: (value: MessageShape<R>) => Buffer.from(toBinary(output, value)),
    responseDeserialize: (value: Buffer) => fromBinary(output, value),
  };
}

const server = new Server();
const sent = new Set<string>();
let presence = 0;
let created = false;
let typing = false;
server.addService(
  {
    listConversations: rpc(
      "/chat.v1.ChatService/ListConversations",
      ListConversationsRequestSchema,
      ListConversationsResponseSchema,
    ),
    createConversation: rpc(
      "/chat.v1.ChatService/CreateConversation",
      CreateConversationRequestSchema,
      CreateConversationResponseSchema,
    ),
    listMessages: rpc(
      "/chat.v1.ChatService/ListMessages",
      ListMessagesRequestSchema,
      ListMessagesResponseSchema,
    ),
    sendMessage: rpc(
      "/chat.v1.ChatService/SendMessage",
      SendMessageRequestSchema,
      SendMessageResponseSchema,
    ),
    subscribe: {
      ...rpc("/chat.v1.ChatService/Subscribe", SubscribeRequestSchema, SubscribeResponseSchema),
      responseStream: true,
    },
    connect: rpc(
      "/presence.v1.PresenceService/Connect",
      ConnectRequestSchema,
      ConnectResponseSchema,
      true,
    ),
  },
  {
    listConversations(
      call: ServerUnaryCall<ListConversationsRequest, ListConversationsResponse>,
      done: sendUnaryData<ListConversationsResponse>,
    ) {
      assert.equal(call.request.pageSize, 20);
      if (!call.request.cursor) {
        return done(
          null,
          create(ListConversationsResponseSchema, {
            conversations: [
              { conversationId: "newer", memberIds: ["fixture_self", "someone_else"] },
            ],
            nextCursor: "older",
          }),
        );
      }
      assert.equal(call.request.cursor, "older");
      done(
        null,
        create(ListConversationsResponseSchema, {
          conversations: [
            {
              conversationId: "frozen_chat",
              memberIds: ["fixture_self", "frozen"],
              isFrozen: true,
            },
            ...(created
              ? [{ conversationId: "conversation", memberIds: ["fixture_self", "peer"] }]
              : []),
          ],
        }),
      );
    },
    createConversation(
      call: ServerUnaryCall<CreateConversationRequest, CreateConversationResponse>,
      done: sendUnaryData<CreateConversationResponse>,
    ) {
      assert.equal(created, false);
      assert.deepEqual(call.request.memberIds, ["fixture_self", "peer"]);
      assert.equal(call.request.hasMatchMessage, false);
      created = true;
      done(
        null,
        create(CreateConversationResponseSchema, {
          conversation: { conversationId: "conversation", memberIds: ["fixture_self", "peer"] },
        }),
      );
    },
    listMessages(
      call: ServerUnaryCall<ListMessagesRequest, ListMessagesResponse>,
      done: sendUnaryData<ListMessagesResponse>,
    ) {
      assert.deepEqual(call.metadata.get("authorization"), ["Bearer fixture-token"]);
      assert.equal(call.request.subjectId, "peer");
      assert.equal(call.request.pageSize, 30);
      done(
        null,
        create(ListMessagesResponseSchema, {
          messages: [
            {
              id: "last",
              conversationId: "conversation",
              createdBy: "peer",
              createdAt: 1780000000000n,
              content: { case: "text", value: { text: "Fixture incoming" } },
            },
            {
              id: "reaction_event",
              conversationId: "conversation",
              createdBy: "peer",
              createdAt: 1780000000001n,
              content: { case: "reaction", value: { messageId: "last", emoji: "👍" } },
            },
          ],
        }),
      );
    },
    sendMessage(
      call: ServerUnaryCall<SendMessageRequest, SendMessageResponse>,
      done: sendUnaryData<SendMessageResponse>,
    ) {
      const { conversationId, quotedMessageId, content, dedupId } = call.request;
      assert.equal(conversationId, "conversation");
      assert.equal(call.request.subjectId, "peer");
      assert.ok(presence > 0);
      if (content.case === "readReceipt") {
        assert.equal(content.value.messageId, "last");
        assert.equal(content.value.userId, "fixture_self");
        assert.equal(content.value.readUntilTimestamp, 1780000000000n);
        return done(null, create(SendMessageResponseSchema));
      }
      if (content.case === "reaction") {
        assert.equal(content.value.messageId, "last");
        assert.equal(content.value.emoji, "👍");
        assert.equal(content.value.type, 2);
        assert.equal(content.value.action, 1);
        return done(null, create(SendMessageResponseSchema));
      }
      if (content.case === "typingIndicated") {
        assert.equal(content.value.isTyping, !typing);
        typing = content.value.isTyping;
        return done(null, create(SendMessageResponseSchema));
      }
      assert.ok(dedupId && !sent.has(dedupId));
      assert.equal(quotedMessageId, "last");
      assert.equal(content.case, "text");
      assert.equal(content.value.text, "Fixture reply");
      assert.equal(content.value.matchMessage, false);
      assert.equal(content.value.messageOrigin, "Native Chat");
      assert.equal(content.value.ays, true);
      assert.equal(typing, false);
      sent.add(dedupId);
      done(
        null,
        create(
          SendMessageResponseSchema,
          dedupId === "uncertain"
            ? { messageId: "incomplete_ack" }
            : { messageId: "server_ack", createdAt: 1780000000001n },
        ),
      );
    },
    connect(call: ServerDuplexStream<ConnectRequest, ConnectResponse>) {
      call.on("end", () => call.end());
      call.on("data", (data) => {
        assert.equal(data.userId, "fixture_self");
        presence++;
        call.write(
          create(ConnectResponseSchema, {
            userId: data.userId,
            timestampMs: data.timestampMs,
            messageId: "present",
          }),
        );
      });
    },
    subscribe(call: ServerWritableStream<SubscribeRequest, SubscribeResponse>) {
      call.write(create(SubscribeResponseSchema));
    },
  },
);
const ports = await Promise.all(
  [1, 2].map(
    () =>
      new Promise<number>((resolve, reject) => {
        server.bindAsync("127.0.0.1:0", ServerCredentials.createInsecure(), (error, port) => {
          if (error) reject(error);
          else resolve(port);
        });
      }),
  ),
);
console.log(JSON.stringify(ports));
