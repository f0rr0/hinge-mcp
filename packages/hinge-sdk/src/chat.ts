import {
  type DescMessage,
  type DescMethod,
  fromBinary,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import {
  Client,
  type ClientReadableStream,
  credentials,
  Metadata,
  type ServiceError,
  status,
} from "@grpc/grpc-js";
import {
  ChatService,
  type ListConversationsRequest,
  type ListMessagesRequest,
  type SendMessageRequest,
  type SendMessageResponse,
  type SubscribeResponse,
} from "./generated/proto/chat/v1/chat_pb.js";
import {
  type Message,
  Reaction_Action,
  Reaction_Type,
} from "./generated/proto/chat/v1/message_pb.js";
import { Health } from "./generated/proto/grpc/health/v1/health_pb.js";
import { PresenceService } from "./generated/proto/presence/v1/presence_pb.js";
import type { Credentials, Device } from "./session.js";

const rpcPath = (method: DescMethod) => `/${method.parent.typeName}/${method.name}`;
export type GrpcPort = 443 | 50051;
export interface GrpcTransport {
  readonly chatPort?: GrpcPort;
  readonly presencePort?: GrpcPort;
}

function serviceAddress(service: "chat" | "presence", port: GrpcPort): string {
  if (port !== 443 && port !== 50051) throw new Error("Expected native gRPC port 443 or 50051");
  return `${service}.hingeprod.net:${port}`;
}
const serialize =
  <D extends DescMessage>(schema: D) =>
  (value: MessageShape<D>) =>
    Buffer.from(toBinary(schema, value));
const deserialize =
  <D extends DescMessage>(schema: D) =>
  (bytes: Buffer) =>
    fromBinary(schema, bytes);

const refusal = new Set([
  status.UNAUTHENTICATED,
  status.PERMISSION_DENIED,
  status.RESOURCE_EXHAUSTED,
  status.FAILED_PRECONDITION,
]);

export interface ChatAction {
  readonly conversationId: string;
  readonly subjectId: string;
  readonly expectedHeadId: string | null;
  readonly confirm: true;
  readonly signal?: AbortSignal;
}

export interface SendTextInput extends ChatAction {
  readonly text: string;
  readonly dedupId: string;
  readonly quotedMessageId?: string;
}

type Payload = Pick<SendMessageRequest, "content" | "dedupId" | "quotedMessageId">;
type Dispatch = (payload: Payload) => Promise<SendMessageResponse>;

function connection(host: string) {
  return new Client(host, credentials.createSsl(), {
    "grpc.enable_retries": 0,
    "grpc.max_receive_message_length": 8 * 1024 * 1024,
    "grpc.enable_http_proxy": 0,
    "grpc.use_local_subchannel_pool": 1,
  });
}

/** Native chat with explicit, bounded read and send operations. */
export class ChatClient {
  #activePage: Client | undefined;
  #streams = new Map<"subscribe" | "chat" | "presence", Client>();
  #device: Device;
  #auth: () => Credentials;
  #onRefusal: (error: Error) => void;
  #closed = false;
  #sending = false;
  #attempted = new Set<string>();
  #abortPresence: (() => void) | undefined;
  #checkMatch: (subjectId: string, signal?: AbortSignal) => Promise<void>;
  #dial: typeof connection;
  #chatHost: string;
  #presenceHost: string;

  constructor(
    device: Device,
    auth: () => Credentials,
    onRefusal: (error: Error) => void,
    checkMatch: (subjectId: string, signal?: AbortSignal) => Promise<void>,
    dial = connection,
    transport: GrpcTransport = {},
  ) {
    this.#device = device;
    this.#auth = auth;
    this.#onRefusal = onRefusal;
    this.#checkMatch = checkMatch;
    this.#dial = dial;
    this.#chatHost = serviceAddress("chat", transport.chatPort ?? 50051);
    this.#presenceHost = serviceAddress("presence", transport.presencePort ?? 50051);
  }

  get sending() {
    return this.#sending;
  }

  #metadata() {
    if (this.#closed) throw new Error("Chat client is closed");
    const auth = this.#auth();
    const device = this.#device;
    const metadata = new Metadata({ idempotentRequest: false });
    const osVersion =
      device.osVersion.split(".").length === 2 ? `${device.osVersion}.0` : device.osVersion;
    for (const [key, value] of Object.entries({
      authorization: `Bearer ${auth.token}`,
      user_id: auth.identityId,
      "x-device-id": device.deviceId,
      "x-install-id": device.installId,
      "x-device-platform": "iOS",
      "x-os-version": osVersion,
      "x-app-version": device.appVersion,
      "x-build-number": device.buildNumber,
    }))
      metadata.set(key, value);
    return metadata;
  }

  #unary<M extends DescMethod>(
    method: M,
    request: MessageShape<M["input"]>,
    signal?: AbortSignal,
  ): Promise<MessageShape<M["output"]>> {
    if (this.#activePage) throw new Error("Wait for the current chat page request");
    signal?.throwIfAborted();
    const metadata = this.#metadata();
    // Bun 1.4.4 can stall a later unary response when reusing an HTTP/2 session.
    const client = this.#dial(this.#chatHost);
    this.#activePage = client;
    return new Promise<MessageShape<M["output"]>>((resolve, reject) => {
      const call = client.makeUnaryRequest(
        rpcPath(method),
        serialize(method.input as M["input"]),
        deserialize(method.output as M["output"]),
        request,
        metadata,
        { deadline: Date.now() + 3_000 },
        (error, result) => {
          signal?.removeEventListener("abort", abort);
          if (error) {
            this.#observeFailure(error);
            reject(error);
          } else if (result) resolve(result);
          else reject(new Error("Hinge gRPC response was empty"));
        },
      );
      const abort = () => call.cancel();
      signal?.addEventListener("abort", abort, { once: true });
    }).finally(() => {
      client.close();
      this.#activePage = undefined;
    });
  }

  async listConversations(
    input: Omit<ListConversationsRequest, "$typeName"> = {},
    signal?: AbortSignal,
  ) {
    if (this.#sending) throw new Error("Wait for the current chat action");
    validatePageSize(input.pageSize, 20);
    return this.#unary(
      ChatService.method.listConversations,
      { $typeName: "chat.v1.ListConversationsRequest", ...input, pageSize: input.pageSize ?? 20 },
      signal,
    );
  }

  async listMessages(
    input: Omit<ListMessagesRequest, "$typeName" | "ascending"> & {
      ascending?: boolean;
    },
    signal?: AbortSignal,
  ) {
    if (this.#sending) throw new Error("Wait for the current chat action");
    if (!input.conversationId.trim() || !input.subjectId.trim()) {
      throw new Error("ListMessages requires the native conversation and participant IDs");
    }
    validatePageSize(input.pageSize, 40);
    if (
      (input.beforeTimestamp !== undefined && input.beforeTimestamp < 0n) ||
      (input.messageId !== undefined && !input.messageId.trim())
    ) {
      throw new Error("Invalid message history anchor");
    }
    return this.#unary(
      ChatService.method.listMessages,
      {
        $typeName: "chat.v1.ListMessagesRequest",
        ...input,
        ascending: input.ascending ?? false,
        pageSize:
          input.pageSize ?? (input.messageId ? 1 : input.beforeTimestamp !== undefined ? 40 : 30),
      },
      signal,
    );
  }

  async #findConversation(identity: string, subjectId: string, signal?: AbortSignal) {
    const cursors = new Set<string>();
    let cursor: string | undefined;
    for (let page = 0; page < 10; page++) {
      const result = await this.#unary(
        ChatService.method.listConversations,
        { $typeName: "chat.v1.ListConversationsRequest", pageSize: 20, cursor },
        signal,
      );
      const matches = result.conversations.filter((item) => matchesPair(item, identity, subjectId));
      if (matches.length > 1) throw new Error("More than one conversation matches this peer");
      if (matches[0] || !result.nextCursor) return matches[0];
      cursor = result.nextCursor;
      if (cursors.has(cursor)) throw new Error("Conversation pagination repeated a cursor");
      cursors.add(cursor);
    }
    throw new Error("Could not verify the conversation within ten native pages");
  }

  /** Passively look up the native thread for an exact peer. */
  findConversation(subjectId: string, signal?: AbortSignal) {
    const identity = this.#auth().identityId;
    if (this.#sending || this.#activePage) throw new Error("Wait for the current chat action");
    if (!subjectId.trim() || subjectId === identity) throw new Error("Expected a distinct peer");
    return this.#findConversation(identity, subjectId, signal);
  }

  async createConversation(input: { subjectId: string; confirm: true; signal?: AbortSignal }) {
    const { subjectId, confirm, signal } = input;
    const identity = this.#auth().identityId;
    if (confirm !== true || !subjectId.trim() || identity === subjectId) {
      throw new Error("Chat creation requires an explicitly selected peer");
    }
    if (this.#sending || this.#activePage) throw new Error("Wait for the current chat action");
    this.#sending = true;
    let dispatched = false;
    try {
      signal?.throwIfAborted();
      await this.#checkMatch(subjectId, signal);
      const existing = await this.#findConversation(identity, subjectId, signal);
      if (existing && !existing.isFrozen)
        return { kind: "existing" as const, conversation: existing };
      if (existing || this.#attempted.has(`create:${subjectId}`)) {
        throw new Error(
          "The match has a frozen conversation or chat creation was already attempted",
        );
      }
      this.#attempted.add(`create:${subjectId}`);
      dispatched = true;
      const response = await this.#unary(
        ChatService.method.createConversation,
        {
          $typeName: "chat.v1.CreateConversationRequest",
          memberIds: [identity, subjectId],
          hasMatchMessage: false,
        },
        signal,
      );
      if (
        !response.conversation ||
        !matchesPair(response.conversation, identity, subjectId) ||
        response.conversation.isFrozen
      ) {
        throw new Error("Hinge did not acknowledge an active conversation for this match");
      }
      return { kind: "created" as const, conversation: response.conversation };
    } catch (error) {
      if (dispatched) {
        this.#onRefusal(new Error("Hinge chat creation needs reconciliation"));
        this.close();
      }
      throw error;
    } finally {
      this.#sending = false;
    }
  }

  async sendText(input: SendTextInput) {
    const { text, dedupId, quotedMessageId } = input;
    if (
      !text.trim() ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(dedupId) ||
      (quotedMessageId !== undefined && !quotedMessageId.trim())
    ) {
      throw new Error("Send requires text, a stable deduplication ID and any exact quote target");
    }
    return this.#chatAction(input, `text:${dedupId}`, (messages) => {
      if (
        quotedMessageId &&
        !messages.some((message) => message.id === quotedMessageId && isDisplayableMessage(message))
      ) {
        throw new Error("Quote target is absent from the current history page");
      }
      return async (dispatch) => {
        const result = await dispatch({
          dedupId,
          ...(quotedMessageId ? { quotedMessageId } : {}),
          content: {
            case: "text",
            value: {
              $typeName: "chat.v1.TextContent",
              text,
              matchMessage: false,
              messageOrigin: "Native Chat",
              ays: true,
            },
          },
        });
        if (!result.messageId || result.createdAt === undefined || result.createdAt <= 0n) {
          throw new Error("Hinge did not acknowledge the text with a message ID and timestamp");
        }
        return result;
      };
    });
  }

  async markRead(input: ChatAction & { readonly messageId: string }) {
    const { messageId, conversationId } = input;
    return this.#chatAction(
      input,
      `read:${conversationId}:${messageId}`,
      (_messages, head, identity) => {
        if (!head || head.id !== messageId || head.createdAt <= 0n) {
          throw new Error("Read receipt requires the latest displayed message");
        }
        return (dispatch) =>
          dispatch({
            content: {
              case: "readReceipt",
              value: {
                $typeName: "chat.v1.ReadReceiptContent",
                userId: identity,
                messageId,
                readUntilTimestamp: head.createdAt,
              },
            },
          });
      },
    );
  }

  async react(input: ChatAction & { readonly messageId: string; readonly emoji: string }) {
    const { conversationId, messageId, emoji } = input;
    if (
      !/\p{Extended_Pictographic}|\p{Regional_Indicator}|[#*0-9]\uFE0F?\u20E3/u.test(emoji) ||
      [...new Intl.Segmenter().segment(emoji)].length !== 1 ||
      emoji.length > 32
    ) {
      throw new Error("Select one emoji reaction");
    }
    return this.#chatAction(
      input,
      `reaction:${conversationId}:${messageId}:${emoji}`,
      (messages) => {
        if (
          !messages.some((message) => message.id === messageId && isDisplayableMessage(message))
        ) {
          throw new Error("Reaction target is absent from the current history page");
        }
        return (dispatch) =>
          dispatch({
            content: {
              case: "reaction",
              value: {
                $typeName: "chat.v1.Reaction",
                messageId,
                emoji,
                type: Reaction_Type.REACTION_TYPE_EMOJI,
                action: Reaction_Action.REACTION_ACTION_ADD,
              },
            },
          });
      },
    );
  }

  async withTyping<T>(input: ChatAction, compose: (signal: AbortSignal) => Promise<T>) {
    const callerSignal = input.signal;
    const outcome = await this.#chatAction(input, undefined, () => async (dispatch) => {
      const budget = AbortSignal.timeout(20_000);
      const signal = callerSignal ? AbortSignal.any([callerSignal, budget]) : budget;
      const setTyping = (isTyping: boolean) =>
        dispatch({
          content: {
            case: "typingIndicated",
            value: { $typeName: "chat.v1.TypingIndicated", isTyping },
          },
        });
      await setTyping(true);
      let onAbort: () => void = () => {};
      try {
        signal.throwIfAborted();
        const value = await Promise.race([
          compose(signal),
          new Promise<never>((_resolve, reject) => {
            onAbort = () => reject(signal.reason);
            if (signal.aborted) onAbort();
            else signal.addEventListener("abort", onAbort, { once: true });
          }),
        ]);
        return { ok: true as const, value };
      } catch (error) {
        return { ok: false as const, error };
      } finally {
        signal.removeEventListener("abort", onAbort);
        if (this.#abortPresence && !callerSignal?.aborted) await setTyping(false);
      }
    });
    if (!outcome.ok) throw outcome.error;
    return outcome.value;
  }

  async #chatAction<T>(
    input: ChatAction,
    key: string | undefined,
    prepare: (
      messages: Message[],
      head: Message | undefined,
      identity: string,
    ) => (dispatch: Dispatch) => Promise<T>,
  ): Promise<T> {
    const { confirm, conversationId, subjectId, expectedHeadId, signal } = input;
    if (confirm !== true || !conversationId.trim() || !subjectId.trim()) {
      throw new Error("Chat action requires confirmation and exact native IDs");
    }
    if (this.#sending || this.#activePage || (key && this.#attempted.has(key))) {
      throw new Error("Another chat action is active or this action was already attempted");
    }
    signal?.throwIfAborted();
    const identity = this.#auth().identityId;
    if (subjectId === identity) throw new Error("Chat action requires a distinct peer");
    this.#sending = true;
    let dispatched = false;
    try {
      await this.#checkMatch(subjectId, signal);
      const conversation = await this.#findConversation(identity, subjectId, signal);
      if (
        !conversation ||
        conversation.conversationId !== conversationId ||
        conversation.isFrozen
      ) {
        throw new Error("The exact conversation is unavailable or frozen");
      }
      const { messages } = await this.#unary(
        ChatService.method.listMessages,
        {
          $typeName: "chat.v1.ListMessagesRequest",
          ascending: false,
          pageSize: 30,
          conversationId,
          subjectId,
        },
        signal,
      );
      const head = conversationHead(messages);
      if (
        messages.some(
          (item) =>
            item.conversationId !== conversationId ||
            (item.createdBy !== identity && item.createdBy !== subjectId),
        ) ||
        (head?.id ?? null) !== expectedHeadId
      ) {
        throw new Error("Conversation head or participants changed before the action");
      }
      const run = prepare(messages, head, identity);
      await this.#presence(identity, signal);
      return await run((payload) => {
        if (!this.#abortPresence) throw new Error("Foreground activity ended before the action");
        signal?.throwIfAborted();
        if (key) this.#attempted.add(key);
        dispatched = true;
        return this.#unary(
          ChatService.method.sendMessage,
          { $typeName: "chat.v1.SendMessageRequest", conversationId, subjectId, ...payload },
          signal,
        );
      });
    } catch (error) {
      if (dispatched) {
        this.#onRefusal(new Error("Hinge chat action needs reconciliation"));
        this.close();
      }
      throw error;
    } finally {
      this.#abortPresence?.();
      this.#sending = false;
    }
  }

  #presence(identity: string, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const metadata = this.#metadata();
    const client = this.#dial(this.#presenceHost);
    const { connect } = PresenceService.method;
    const stream = client.makeBidiStreamRequest(
      rpcPath(connect),
      serialize(connect.input),
      deserialize(connect.output),
      metadata,
      { deadline: Date.now() + 45_000 },
    );
    const cancel = () => {
      if (this.#abortPresence !== cancel) return;
      signal?.removeEventListener("abort", cancel);
      this.#abortPresence = undefined;
      stream.cancel();
      client.close();
    };
    this.#abortPresence = cancel;
    signal?.addEventListener("abort", cancel, { once: true });
    return new Promise<void>((resolve, reject) => {
      const timestampMs = BigInt(Date.now());
      const timeout = setTimeout(() => {
        reject(new Error("Timed out waiting for foreground acknowledgment"));
        cancel();
      }, 10_000);
      stream.once("data", (frame) => {
        clearTimeout(timeout);
        if (frame.userId === identity && frame.messageId && frame.timestampMs > 0n) resolve();
        else {
          reject(new Error("Invalid foreground acknowledgment"));
          cancel();
        }
      });
      stream.on("error", (error) => {
        clearTimeout(timeout);
        reject(error);
        cancel();
        this.#observeFailure(error);
      });
      stream.once("status", () => {
        clearTimeout(timeout);
        if (this.#abortPresence === cancel) cancel();
        reject(new Error("Foreground activity ended"));
      });
      stream.write({
        $typeName: "presence.v1.ConnectRequest",
        userId: identity,
        timestampMs,
      });
    });
  }

  /** Open one passive subscription with a six-minute deadline. */
  subscribe(signal: AbortSignal): ClientReadableStream<SubscribeResponse> {
    return this.#stream(
      "subscribe",
      ChatService.method.subscribe,
      { $typeName: "chat.v1.SubscribeRequest" },
      signal,
    );
  }

  watchHealth(service: "chat" | "presence", signal: AbortSignal) {
    if (service !== "chat" && service !== "presence") throw new Error("Unknown health service");
    return this.#stream(
      service,
      Health.method.watch,
      { $typeName: "grpc.health.v1.HealthCheckRequest", service: "" },
      signal,
    );
  }

  #stream<M extends DescMethod>(
    key: "subscribe" | "chat" | "presence",
    method: M,
    request: MessageShape<M["input"]>,
    signal: AbortSignal,
  ) {
    if (this.#streams.has(key)) throw new Error("A stream of this kind is already active");
    signal.throwIfAborted();
    const metadata = this.#metadata();
    const client = this.#dial(key === "presence" ? this.#presenceHost : this.#chatHost);
    const call = client.makeServerStreamRequest(
      rpcPath(method),
      serialize(method.input as M["input"]),
      deserialize(method.output as M["output"]),
      request,
      metadata,
      { deadline: Date.now() + (key === "subscribe" ? 360_000 : 30_000) },
    );
    this.#streams.set(key, client);
    const abort = () => call.cancel();
    signal.addEventListener("abort", abort, { once: true });
    call.on("error", (error) => this.#observeFailure(error));
    call.once("status", () => {
      signal.removeEventListener("abort", abort);
      this.#streams.delete(key);
      client.close();
    });
    return call;
  }

  #observeFailure(error: ServiceError): void {
    if (refusal.has(error.code)) {
      this.#onRefusal(error);
      this.close();
    }
  }

  close(): void {
    this.#closed = true;
    this.#abortPresence?.();
    this.#activePage?.close();
    for (const client of this.#streams.values()) client.close();
  }
}

function validatePageSize(value: number | undefined, max: number): void {
  if (value !== undefined && (!Number.isInteger(value) || value < 1 || value > max)) {
    throw new Error(`Page size must be an integer between 1 and ${max}`);
  }
}

function matchesPair(
  item: { conversationId: string; memberIds: string[] },
  identity: string,
  subjectId: string,
): boolean {
  return (
    Boolean(item.conversationId) &&
    item.memberIds.length === 2 &&
    item.memberIds.includes(identity) &&
    item.memberIds.includes(subjectId)
  );
}

export function isDisplayableMessage(message: Message): boolean {
  return (
    message.content.case === "text" ||
    message.content.case === "file" ||
    message.content.case === "unsupported"
  );
}

export function conversationHead(messages: readonly Message[]): Message | undefined {
  let latest: Message | undefined;
  for (const message of messages) {
    if (isDisplayableMessage(message) && (!latest || message.createdAt > latest.createdAt)) {
      latest = message;
    }
  }
  return latest;
}
