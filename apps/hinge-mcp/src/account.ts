import { createHash, randomUUID } from "node:crypto";
import {
  conversationHead,
  type HingeClient,
  HingeHttpError,
  isDisplayableMessage,
  type Message,
  presentMessage,
  presentPreferences,
  presentProfile,
  type ResponseData,
  readMedia,
} from "hinge-sdk";
import { HingeMcpError, type Intent, type Send, type SendStore } from "./store";

const headLifetime = 5 * 60_000;
const maxPendingReads = 8;
const connectionHalted = "This client stopped after a Hinge error";
const sendFailure =
  "The send or its outcome could not be confirmed. Check Hinge before reconciling.";

class UnavailableConversation extends HingeMcpError {
  constructor() {
    super("The chat is no longer active or has a different conversation ID");
  }
}

type NativeClient = Pick<HingeClient, "read" | "write" | "snapshot" | "close"> & {
  chat: Pick<
    HingeClient["chat"],
    "findConversation" | "listConversations" | "listMessages" | "sendText"
  >;
};
type Key = Pick<Intent, "profile_id" | "conversation_id">;
type Selection = {
  profile_id: Key["profile_id"];
  conversation_id?: Key["conversation_id"] | undefined;
};
type Cursor = { timestamp: string; message_id: string };
type Evidence = ReturnType<typeof headEvidence>;
type PublicContent = NonNullable<ResponseData<"getPublicProfileContent">[number]["content"]>;
type DiscoverPhoto = NonNullable<PublicContent["photos"]>[number];
type DiscoverCard = {
  profileId: string;
  origin: ResponseData<"getRecommendations">["feeds"][number]["origin"];
  ratingToken: string;
  hasPairing: boolean;
  photos: readonly DiscoverPhoto[];
  checked: number;
};

function headEvidence(messages: Message[], hidden: boolean) {
  const head = conversationHead(messages);
  const source = createHash("sha256")
    .update(
      JSON.stringify(
        {
          hidden,
          messages: messages
            .filter((item) => isDisplayableMessage(item) || item.content.case === "reaction")
            .sort((a, b) => a.id.localeCompare(b.id))
            .map((item) => [
              item.id,
              item.createdBy,
              item.createdAt,
              item.updatedAt,
              item.quotedMessageId,
              item.content,
            ]),
        },
        (_key, value) => (typeof value === "bigint" ? value.toString() : value),
      ),
    )
    .digest("hex");
  return { headId: head?.id ?? null, source, messages: messages.map(presentMessage) };
}

export class Account {
  #client: NativeClient | undefined;
  #busy = false;
  #closedReason: string | undefined;
  #pendingReads = 0;
  #readTail = Promise.resolve();
  #contexts = new Map<string, { key: Key; evidence: Evidence; checked: number }>();
  #discover: DiscoverCard | undefined;

  constructor(
    readonly id: string,
    private readonly connect: (signal: AbortSignal) => Promise<NativeClient>,
    private readonly store: () => SendStore,
    private readonly now = Date.now,
  ) {}

  close() {
    this.#close("This Hinge connection is closed");
  }

  #close(reason: string) {
    if (this.#closedReason) return;
    this.#closedReason = reason;
    this.#client?.close();
  }

  reset() {
    if (this.#busy || this.#pendingReads)
      throw new HingeMcpError("Another account operation is still running");
    this.close();
  }

  async #run<T>(signal: AbortSignal, operation: (client: NativeClient) => Promise<T>) {
    if (this.#busy) throw new HingeMcpError("Another account operation is still running");
    if (this.#closedReason) throw new HingeMcpError(this.#closedReason);
    signal.throwIfAborted();
    this.#busy = true;
    try {
      const client = this.#client ?? (await this.connect(signal));
      if (this.#closedReason) {
        client.close();
        throw new HingeMcpError(this.#closedReason);
      }
      this.#client = client;
      return await operation(client);
    } catch (error) {
      if (error instanceof HingeMcpError) throw error;
      this.#close(connectionHalted);
      if (!this.#client && !(error instanceof HingeHttpError))
        throw new HingeMcpError("Could not verify the Hinge profile for the saved session.");
      throw new HingeMcpError(
        error instanceof HingeHttpError
          ? error.message
          : "Hinge request failed. Check the local session and provider before reconnecting.",
      );
    } finally {
      this.#busy = false;
    }
  }

  async #read<T>(signal: AbortSignal, operation: (client: NativeClient) => Promise<T>) {
    signal.throwIfAborted();
    if (this.#pendingReads >= maxPendingReads)
      throw new HingeMcpError(
        "Too many Hinge reads are waiting. Wait for them to finish and try again.",
      );
    this.#pendingReads += 1;
    const read = this.#readTail.then(() => this.#run(signal, operation));
    const finish = () => {
      this.#pendingReads -= 1;
    };
    this.#readTail = read.then(finish, finish);
    return read;
  }

  self(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const { data } = await client.read("getSelfProfile", { signal });
      if (data.userId !== this.id) throw new Error("Hinge returned a different account");
      const profile = data.profile;
      return {
        account_id: this.id,
        name: [profile.firstName, profile.lastName].filter(Boolean).join(" "),
        age: profile.age,
        height_cm: profile.height,
        paused: data.paused,
      };
    });
  }

  prompts(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const { data } = await client.read("getSelfContent", { signal });
      return {
        account_id: this.id,
        prompts: (data.content?.answers ?? []).map((answer) => ({
          prompt_id: answer.contentId,
          question_id: answer.questionId,
          position: answer.position,
          answer: answer.response,
          type: answer.type,
        })),
      };
    });
  }

  updatePrompt(promptId: string, current: string, replacement: string, signal: AbortSignal) {
    return this.#run(signal, async (client) => {
      const { data } = await client.read("getSelfContent", { signal });
      const answers = data.content?.answers ?? [];
      const selected = answers.filter((answer) => answer.contentId === promptId);
      const [prompt] = selected;
      if (selected.length !== 1 || prompt?.response !== current)
        throw new HingeMcpError("This prompt changed. Read the current answers before editing.");
      if (new Set(answers.map(({ position }) => position)).size !== answers.length) {
        throw new HingeMcpError("Edit this profile in Hinge to preserve all its existing answers.");
      }
      if (current === replacement)
        return { status: "already_current", prompt_id: promptId, answer: replacement };
      // A sparse or non-text answer can be displayed but cannot be round-tripped in a PUT.
      const body = answers.map(({ contentId, position, questionId, response, type }) => {
        if (
          !contentId?.trim() ||
          position == null ||
          !Number.isSafeInteger(position) ||
          position < 0 ||
          !questionId?.trim() ||
          response == null ||
          type !== "text"
        ) {
          throw new HingeMcpError(
            "Edit this profile in Hinge to preserve all its existing answers.",
          );
        }
        return {
          position,
          questionId,
          textAnswer: { response: contentId === promptId ? replacement : response },
        };
      });
      try {
        await client.write("updateAnswers", { confirm: true, body, signal });
        const { data: saved } = await client.read("getSelfContent", { signal });
        const updated = saved.content?.answers ?? [];
        const savedPrompt = updated.find((answer) => answer.position === prompt.position);
        if (
          !savedPrompt?.contentId ||
          updated.length !== body.length ||
          body.some(
            ({ position, questionId, textAnswer }) =>
              !updated.some(
                (answer) =>
                  answer.position === position &&
                  answer.questionId === questionId &&
                  answer.type === "text" &&
                  answer.response === textAnswer.response,
              ),
          )
        )
          throw new Error("Hinge returned a different profile answer list");
        return { status: "updated", prompt_id: savedPrompt.contentId, answer: replacement };
      } catch (error) {
        if (error instanceof HingeHttpError && error.response.status < 500) throw error;
        this.#close(connectionHalted);
        throw new HingeMcpError(
          "The profile edit could not be confirmed. Check your profile in Hinge before trying again.",
        );
      }
    });
  }

  discover(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      this.#discover = undefined;
      const { data } = await client.read("getRecommendations", {
        body: { playerId: this.id, filterCircleMembers: false, activeToday: false, newHere: false },
        signal,
      });
      const feed = data.feeds.find(
        (item) => item.origin === "compatibles" && item.permission === "feeds_standard",
      );
      const subject = feed?.subjects[0];
      if (!feed || !subject) return { account_id: this.id, profile: null, photos: [] };
      this.#distinctPeer(subject.subjectId);
      if (!feed.viewToken?.trim()) throw new HingeMcpError("This Discover profile is unavailable.");
      const body = { ids: [subject.subjectId], viewToken: feed.viewToken };
      const { data: contents } = await client.read("getPublicProfileContent", { body, signal });
      const [profileContent] = contents;
      if (contents.length !== 1 || profileContent?.userId !== subject.subjectId)
        throw new Error("Hinge returned different Discover profile content");
      const photos = (profileContent.content?.photos ?? []).filter(
        (photo) => !photo.videoUrl && photo.contentId?.trim(),
      );
      const { data: profiles } = await client.read("getPublicProfiles", { body, signal });
      const [profile] = profiles;
      if (profiles.length !== 1 || profile?.userId !== subject.subjectId)
        throw new Error("Hinge returned a different Discover profile");
      this.#discover = {
        profileId: profile.userId,
        origin: feed.origin,
        ratingToken: subject.ratingToken,
        hasPairing: Boolean(subject.pairing),
        photos,
        checked: this.now(),
      };
      return {
        account_id: this.id,
        profile: presentProfile(profile, profileContent),
        photos: photos.map(({ contentId, caption }) => ({ photo_id: contentId, caption })),
      };
    });
  }

  #discoverPhoto(profileId: string, photoId: string) {
    const card = this.#discover;
    const photo = card?.photos.find((item) => item.contentId === photoId);
    if (card?.profileId !== profileId || this.now() - card.checked > headLifetime || !photo)
      throw new HingeMcpError("Read the current Discover profile and choose one of its photos.");
    return { card, photo };
  }

  viewPhoto(profileId: string, photoId: string, signal: AbortSignal) {
    const { photo } = this.#discoverPhoto(profileId, photoId);
    return readMedia(photo.url, { signal });
  }

  likePhoto(profileId: string, photoId: string, comment: string | undefined, signal: AbortSignal) {
    return this.#run(signal, async (client) => {
      const { card, photo } = this.#discoverPhoto(profileId, photoId);
      const { boundingBox, cdnId, contentId, selfieVerified, url, caption, promptId } = photo;
      if (!boundingBox || !cdnId?.trim() || !contentId || selfieVerified == null)
        throw new HingeMcpError(
          "This photo is missing details required for a Like. Check it in Hinge.",
        );
      this.#discover = undefined;
      const { data: limit } = await client.read("getLikeLimit", { signal });
      if (limit.likesLeft !== -1 && (!Number.isSafeInteger(limit.likesLeft) || limit.likesLeft < 1))
        throw new HingeMcpError("Hinge reports no standard Likes available.");
      const review =
        comment === undefined
          ? undefined
          : (
              await client.read("reviewMessageText", {
                body: { receiverId: profileId, text: comment },
                signal,
              })
            ).data;
      if (review && (review.isHarmful !== false || !review.hcmRunId))
        throw new HingeMcpError("Hinge did not clear the selected comment.");
      try {
        await client.write("rateOrSkipUser", {
          confirm: true,
          signal,
          body: {
            subjectId: profileId,
            origin: card.origin,
            rating: comment === undefined ? "like" : "note",
            initiatedWith: "standard",
            ratingId: randomUUID().toUpperCase(),
            ratingToken: card.ratingToken,
            sessionId: client.snapshot().device.sessionId,
            hasPairing: card.hasPairing,
            created: new Date(this.now()).toISOString(),
            ...(review && { hcmRunId: review.hcmRunId }),
            content: {
              photo: {
                boundingBox,
                cdnId,
                contentId,
                selfieVerified,
                url,
                ...(caption != null && { caption }),
                ...(promptId != null && { promptId }),
              },
              ...(comment !== undefined && { comment }),
            },
          },
        });
        return { status: "accepted", profile_id: profileId, photo_id: photoId };
      } catch (error) {
        if (error instanceof HingeHttpError && error.response.status < 500) throw error;
        this.#close(connectionHalted);
        throw new HingeMcpError(
          "Hinge did not confirm the Like. Check the app before trying again.",
        );
      }
    });
  }

  filters(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const { data } = await client.read("getSelfPreferences", { signal });
      return { account_id: this.id, preferences: presentPreferences(data) };
    });
  }

  matches(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const { data } = await client.read("listConnections", { signal });
      return {
        account_id: this.id,
        matches: data.connections.map((match) => ({
          profile_id: match.subjectId,
          hidden: match.isHidden,
          ended: match.chatEnded || match.chatEndedByMe,
          matched_at: match.receivedTime,
        })),
      };
    });
  }

  likes(signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const { data } = await client.read("listLikes", { signal });
      return {
        account_id: this.id,
        likes: data.likes.map((like) => ({
          profile_id: like.subjectId,
          received_at: like.created,
          kind: like.initiatedWith,
        })),
        hidden_count: data.hiddenLikes.length,
      };
    });
  }

  profile(profileId: string, signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      this.#distinctPeer(profileId);
      const match = await this.#match(client, profileId, signal);
      if (!match.viewToken?.trim()) throw new HingeMcpError("This match profile is unavailable.");
      const body = { ids: [profileId], viewToken: match.viewToken };
      const { data: profiles } = await client.read("getPublicProfiles", { body, signal });
      const [profile] = profiles;
      if (profiles.length !== 1 || profile?.userId !== profileId)
        throw new Error("Hinge returned a different profile");
      const { data: contents } = await client.read("getPublicProfileContent", { body, signal });
      const [content] = contents;
      if (contents.length !== 1 || content?.userId !== profileId)
        throw new Error("Hinge returned different profile content");
      return { account_id: this.id, profile: presentProfile(profile, content) };
    });
  }

  conversations(cursor: string | undefined, signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const page = await client.chat.listConversations({ cursor }, signal);
      const conversations = page.conversations.flatMap((item) => {
        const [a, b] = item.memberIds;
        if (!a || !b || a === b || item.memberIds.length !== 2 || (a !== this.id && b !== this.id))
          return [];
        return [
          {
            profile_id: a === this.id ? b : a,
            conversation_id: item.conversationId,
            frozen: item.isFrozen === true,
            last_activity: item.lastActivity.toString(),
          },
        ];
      });
      return { account_id: this.id, conversations, next_cursor: page.nextCursor || null };
    });
  }

  async context(selection: Selection, before: Cursor | undefined, signal: AbortSignal) {
    return this.#read(signal, async (client) => {
      const page = await this.#page(client, selection, before, signal);
      const checked = page.checkedAt;
      const evidence = headEvidence(page.messages, page.hidden);
      let contextId: string | null = null;
      if (page.conversationId !== null && before === undefined) {
        for (const [id, context] of this.#contexts) {
          if (checked - context.checked > headLifetime || this.#contexts.size >= 32)
            this.#contexts.delete(id);
        }
        contextId = randomUUID();
        this.#contexts.set(contextId, {
          key: { profile_id: selection.profile_id, conversation_id: page.conversationId },
          evidence,
          checked,
        });
      }
      const oldest = page.messages.reduce<Message | undefined>(
        (previous, message) =>
          !previous ||
          message.createdAt < previous.createdAt ||
          (message.createdAt === previous.createdAt && message.id < previous.id)
            ? message
            : previous,
        undefined,
      );
      return {
        account_id: this.id,
        profile_id: selection.profile_id,
        conversation_id: page.conversationId,
        status: page.conversationId === null ? "no_chat" : "active",
        context_id: contextId,
        checked_at: new Date(checked).toISOString(),
        hidden: page.hidden,
        head_id: before === undefined ? evidence.headId : null,
        messages: evidence.messages,
        has_more: page.hasMore,
        next_before:
          page.hasMore && oldest
            ? { timestamp: oldest.createdAt.toString(), message_id: oldest.id }
            : null,
      };
    });
  }

  #stage(contextId: string, messages: Intent["bubbles"], validUntil: string | undefined) {
    const context = this.#contexts.get(contextId);
    const now = this.now();
    if (!context || now - context.checked > headLifetime) {
      throw new HingeMcpError("Read a fresh head for the selected conversation first");
    }
    const { key, evidence } = context;
    const quotePreviews = messages.map((bubble) => {
      if (!bubble.quote_id) return null;
      const target = evidence.messages.find((item) => item.id === bubble.quote_id);
      if (
        !target ||
        (target.kind !== "text" && target.kind !== "file" && target.kind !== "unsupported")
      )
        throw new HingeMcpError("The exact quote target must be in the current chat page");
      return target.text ?? target.attachmentType ?? "Unsupported message";
    });
    const expiresAt = Math.min(
      context.checked + headLifetime,
      validUntil ? Date.parse(validUntil) : Infinity,
    );
    if (!Number.isFinite(expiresAt) || expiresAt <= now)
      throw new HingeMcpError("The message's validity window has passed");
    return this.store().stage(
      contextId,
      {
        ...key,
        head_id: evidence.headId,
        source: evidence.source,
        bubbles: messages,
        quote_previews: quotePreviews,
      },
      expiresAt,
    );
  }

  sendStatus(sendId: string) {
    return this.store().get(sendId);
  }

  async sendMessage(
    contextId: string,
    messages: Intent["bubbles"],
    validUntil: string | undefined,
    signal: AbortSignal,
  ): Promise<Send> {
    const store = this.store();
    signal.throwIfAborted();
    const previous = store.find(contextId) ?? this.#stage(contextId, messages, validUntil);
    if (JSON.stringify(previous.intent.bubbles) !== JSON.stringify(messages))
      throw new HingeMcpError("That context ID is already bound to a different message");
    const approvalId = previous.id;
    if (previous.attempted_at !== null || previous.status === "stale") return previous;
    const ready = store.checkReady(approvalId, this.now());
    if (this.#pendingReads)
      throw new HingeMcpError("Wait for the pending Hinge reads before sending");
    return this.#run(signal, async (client) => {
      signal.throwIfAborted();
      let page: { messages: Message[]; hidden: boolean; checkedAt: number };
      try {
        page = await this.#page(client, ready.intent, undefined, signal);
      } catch (error) {
        if (error instanceof UnavailableConversation) return store.stale(approvalId);
        throw error;
      }
      const current = headEvidence(page.messages, page.hidden);
      if (current.source !== ready.intent.source || current.headId !== ready.intent.head_id)
        return store.stale(approvalId);
      const now = this.now();
      if (now - page.checkedAt >= 60_000) throw new HingeMcpError("The passive head check expired");
      signal.throwIfAborted();
      const claim = store.claim(approvalId, now);
      const { intent } = claim;
      let expectedHeadId = current.headId;
      try {
        for (const [index, bubble] of intent.bubbles.entries()) {
          const requestId = claim.request_ids[index];
          if (!requestId) throw new Error("Missing native send ID");
          const remaining = claim.expires_at - this.now();
          if (remaining <= 0) throw new Error("Send request expired");
          const response = await client.chat.sendText({
            subjectId: intent.profile_id,
            conversationId: intent.conversation_id,
            expectedHeadId,
            ...(bubble.quote_id ? { quotedMessageId: bubble.quote_id } : {}),
            dedupId: requestId.toUpperCase(),
            text: bubble.text,
            confirm: true,
            signal: AbortSignal.any([signal, AbortSignal.timeout(remaining)]),
          });
          if (
            !response.messageId ||
            response.messageId === expectedHeadId ||
            response.createdAt === undefined ||
            response.createdAt <= 0n
          )
            throw new Error("Missing native acknowledgment");
          store.acknowledge(
            approvalId,
            index,
            {
              message_id: response.messageId,
              created_at: response.createdAt.toString(),
            },
            this.now(),
          );
          expectedHeadId = response.messageId;
        }
      } catch {
        this.#close(connectionHalted);
        return store.attention(approvalId, sendFailure, this.now());
      }
      return store.get(approvalId);
    });
  }

  #distinctPeer(profileId: string) {
    if (profileId === this.id) throw new HingeMcpError("Select a distinct matched profile");
  }

  async #match(client: NativeClient, profileId: string, signal: AbortSignal) {
    const { data } = await client.read("getConnectionDetail", {
      path: { subjectId: profileId },
      signal,
    });
    if (data.subjectId !== profileId) throw new Error("Hinge returned a different match");
    if (data.chatEnded || data.chatEndedByMe) throw new UnavailableConversation();
    return data;
  }

  async #page(
    client: NativeClient,
    selection: Selection,
    before: Cursor | undefined,
    signal: AbortSignal,
  ) {
    const { profile_id: peer, conversation_id: requestedThread } = selection;
    this.#distinctPeer(peer);
    const match = await this.#match(client, peer, signal);
    const conversation = await client.chat.findConversation(peer, signal);
    if (!conversation && requestedThread === undefined && before === undefined) {
      return {
        conversationId: null,
        messages: [],
        hasMore: false,
        hidden: match.isHidden,
        checkedAt: this.now(),
      };
    }
    if (
      !conversation ||
      (requestedThread !== undefined && conversation.conversationId !== requestedThread) ||
      conversation.isFrozen ||
      conversation.memberIds.length !== 2 ||
      !conversation.memberIds.includes(this.id) ||
      !conversation.memberIds.includes(peer)
    )
      throw new UnavailableConversation();
    const thread = conversation.conversationId;
    const beforeTimestamp = before ? BigInt(before.timestamp) : undefined;
    const page = await client.chat.listMessages(
      {
        subjectId: peer,
        conversationId: thread,
        ...(before && { beforeTimestamp, messageId: before.message_id, pageSize: 40 }),
      },
      signal,
    );
    const checkedAt = this.now();
    const unique = new Set(page.messages.map((message) => message.id));
    if (
      unique.size !== page.messages.length ||
      page.messages.some(
        (message) =>
          message.conversationId !== thread ||
          (message.createdBy !== peer && message.createdBy !== this.id) ||
          !message.id ||
          message.createdAt <= 0n ||
          (before &&
            beforeTimestamp !== undefined &&
            (message.createdAt > beforeTimestamp ||
              (message.createdAt === beforeTimestamp && message.id >= before.message_id))),
      )
    )
      throw new Error("Hinge returned unrelated or invalid messages");
    return {
      conversationId: thread,
      messages: page.messages,
      hasMore: page.hasMore,
      hidden: match.isHidden,
      checkedAt,
    };
  }
}
