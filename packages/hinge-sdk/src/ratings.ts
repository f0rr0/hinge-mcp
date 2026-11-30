import type { RequestBody, ResponseData } from "./contracts.js";

type Rate = RequestBody<"rateOrSkipUser">;
type Accept = RequestBody<"respondToRate">;
type Feed = ResponseData<"getRecommendations">;
type Likes = ResponseData<"listLikes">;
type Content = ResponseData<"getPublicProfileContent">;
type ReviewInput = RequestBody<"reviewMessageText">;
type Review = ResponseData<"reviewMessageText">;

/** Volatile grants scoped to the current client and most recently fetched page. */
export class RatingContext {
  feed?: Feed;
  likes?: Likes;
  likeSubject?: string;
  #content = new Map<string, Content[number]["content"]>();
  #reviews = new Map<string, Pick<ReviewInput, "text"> & Pick<Review, "hcmRunId" | "isHarmful">>();

  observeContent(content: Content) {
    for (const item of content) this.#content.set(item.userId, item.content);
  }

  observeReview(input: ReviewInput, review: Review) {
    this.#reviews.set(input.receiverId, {
      text: input.text,
      hcmRunId: review.hcmRunId,
      isHarmful: review.isHarmful,
    });
  }

  checkInitiate(input: Rate, sessionId: string) {
    const feed = this.feed?.feeds.find(
      (feed) =>
        feed.origin === input.origin &&
        feed.subjects.some(
          (subject) =>
            subject.subjectId === input.subjectId &&
            subject.ratingToken === input.ratingToken &&
            Boolean(subject.pairing) === input.hasPairing,
        ),
    );
    if (!feed || !input.ratingToken.trim() || input.sessionId !== sessionId) {
      throw new Error("Rating requires the current recommendation ticket and session");
    }
    if (input.rating === "skip") {
      if (input.content || input.hcmRunId) throw new Error("A skip cannot include content");
      return;
    }
    const { content } = input;
    if ((input.rating !== "like" && input.rating !== "note") || !content) {
      throw new Error("Only captured standard Like, note and skip actions are supported");
    }
    const profile = this.#content.get(input.subjectId);
    const { photo, prompt, video, comment } = content;
    const selectedId = video?.contentId ?? photo?.contentId;
    const videoPrompt = profile?.videoPrompt;
    if (
      !profile ||
      (prompt && (photo || video)) ||
      (!prompt && !photo) ||
      (prompt &&
        !profile.answers?.some(
          (answer) => answer.contentId === prompt.contentId && answer.response === prompt.answer,
        )) ||
      (photo &&
        !video &&
        !profile.photos?.some(
          (asset) => asset.contentId === selectedId && asset.url === photo.url,
        )) ||
      (video &&
        (!photo ||
          photo.contentId !== selectedId ||
          photo.url !== video.thumbnail ||
          !(
            (videoPrompt &&
              videoPrompt.contentId === selectedId &&
              videoPrompt.videoUrl === video.url &&
              videoPrompt.thumbnailUrl === video.thumbnail) ||
            profile.photos?.some(
              (asset) => asset.contentId === selectedId && asset.videoUrl === video.url,
            )
          )))
    ) {
      throw new Error("Choose one asset or answer from the fetched profile");
    }
    if (input.rating === "note") {
      const review = this.#reviews.get(input.subjectId);
      if (
        !comment?.trim() ||
        !review ||
        review.isHarmful !== false ||
        review.text !== comment ||
        !input.hcmRunId ||
        input.hcmRunId !== review.hcmRunId
      ) {
        throw new Error("Submit the exact cleared note after text review");
      }
    } else if (comment !== undefined || input.hcmRunId !== undefined) {
      throw new Error("A plain Like cannot include a note or review token");
    }
  }

  checkAccept(input: Accept, sessionId: string) {
    if (
      input.rating !== "like" ||
      input.origin !== "like" ||
      input.sessionId !== sessionId ||
      input.sortType !== "recommended" ||
      input.initiatedWith !== "standard" ||
      (this.likeSubject !== input.subjectId &&
        !this.likes?.likes.some((like) => like.subjectId === input.subjectId))
    ) {
      throw new Error("Acceptance requires one incoming Like from the current visible queue");
    }
  }

  clear() {
    delete this.feed;
    delete this.likes;
    delete this.likeSubject;
    this.#content.clear();
    this.#reviews.clear();
  }
}
