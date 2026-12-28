import type { ResponseData } from "./contracts.js";
import type { Message } from "./generated/proto/chat/v1/message_pb.js";
import { labels } from "./labels.js";

export type LabelFamily = keyof typeof labels;
export function label(family: LabelFamily, id: number): string | number {
  return (labels[family] as Readonly<Record<number, string>>)[id] ?? id;
}

type PublicUser = ResponseData<"getPublicProfiles">[number];
type PublicContent = ResponseData<"getPublicProfileContent">[number];

/** Display public profile fields without contact details or media URLs. */
export function presentProfile(user: PublicUser, content?: PublicContent) {
  if (content && user.userId !== content.userId)
    throw new Error("Profile and content belong to different users");
  const profile = user.profile;
  const poll = content?.content?.promptPoll;
  const dateIdea = content?.content?.dateIdea;
  const names = [profile.firstName, profile.lastName].filter(Boolean);
  const traits = {
    "Dating intention":
      profile.datingIntention == null
        ? undefined
        : label("DatingIntention", profile.datingIntention),
    "Relationship type": attribute("RelationshipType", profile.relationshipTypeIds),
    "Gender identity": attribute("GenderIdentities", profile.genderIdentityId),
    "Education level": attribute("EducationAttained", profile.educationAttained),
    "Sexual orientation": attribute("SexualOrientations", profile.sexualOrientations),
    Pronouns: attribute("Pronouns", profile.pronouns),
    Religion: attribute("Religion", profile.religions),
    Politics: attribute("Politics", profile.politics),
    Ethnicity: attribute("Ethnicities", profile.ethnicities),
    Children: attribute("Children", profile.children),
    "Family plans": attribute("FamilyPlans", profile.familyPlans),
    Languages: attribute("LanguagesSpoken", profile.languagesSpoken),
    Pets: attribute("Pets", profile.pets),
    Zodiac: attribute("ZodiacSign", profile.zodiac),
    Drinking: attribute("Drinking", profile.drinking),
    Smoking: attribute("Smoking", profile.smoking),
    Marijuana: attribute("Marijuana", profile.marijuana),
    Drugs: attribute("Drugs", profile.drugs),
  };
  return {
    id: user.userId,
    name: names.join(" "),
    age: profile.age,
    location: profile.location?.name,
    heightCm: profile.height,
    hometown: profile.hometown,
    jobTitle: profile.jobTitle,
    workplace: profile.works,
    schools: profile.educations,
    selfieVerified: profile.selfieVerified,
    traits: Object.fromEntries(Object.entries(traits).filter(([, value]) => value !== undefined)),
    traitDetails: {
      datingIntention: profile.datingIntentionText,
      relationshipType: profile.relationshipTypesText,
      ethnicity: profile.ethnicitiesText,
    },
    answers: content?.content?.answers?.map((answer) => ({
      id: answer.contentId,
      questionId: answer.questionId,
      answer: answer.response,
      type: answer.type,
      transcript: answer.transcription,
      transcriptionStatus: answer.transcriptionMetadata?.status,
    })),
    gallery: content?.content?.photos?.map((photo) => ({
      id: photo.contentId,
      kind: photo.videoUrl ? ("video" as const) : ("photo" as const),
      caption: photo.caption,
      promptId: photo.promptId,
    })),
    poll: poll && { id: poll.contentId, questionId: poll.questionId, options: poll.options },
    dateIdea: dateIdea && {
      id: dateIdea.contentId,
      options: dateIdea.options,
      timeOptions: dateIdea.timeOptions,
    },
    videoPrompt: content?.content?.videoPrompt && {
      id: content.content.videoPrompt.contentId,
      questionId: content.content.videoPrompt.questionId,
    },
  };
}

function attribute(family: LabelFamily, raw: number | readonly number[] | null | undefined) {
  return typeof raw === "number" ? label(family, raw) : raw?.map((id) => label(family, id));
}

export function presentPreferences(preferences: ResponseData<"getSelfPreferences">) {
  const groups = [0, 1, 3] as const;
  return {
    interestedIn: preferences.genderPreferences?.map((id) => label("GenderPreferences", id)),
    datingIntentions: preferences.datingIntentions?.map((id) => label("DatingIntention", id)),
    relationshipTypes: preferences.relationshipTypes?.map((id) => label("RelationshipType", id)),
    ranges: groups.map((id) => ({
      group: label("GenderPreferences", id),
      age: preferences.genderedAgeRanges?.[id],
      heightCm: preferences.genderedHeightRanges?.[id],
    })),
    distance: {
      value: preferences.maxDistance,
      filterType: preferences.distanceFilterType,
      mode:
        preferences.distanceFilterType === 1
          ? "Radius"
          : preferences.distanceFilterType === 2
            ? "Polygon"
            : preferences.distanceFilterType,
      polygon: preferences.distancePolygon,
    },
    dealbreakers: preferences.dealbreakers,
  };
}

export function presentMessage(message: Message) {
  const { content } = message;
  const timestamp = Number(message.createdAt);
  const date = new Date(timestamp);
  return {
    id: message.id,
    senderId: message.createdBy,
    sentAt: Number.isFinite(date.valueOf()) ? date.toISOString() : message.createdAt.toString(),
    replyTo: message.quotedMessageId,
    kind: content.case,
    text: content.case === "text" ? content.value.text : undefined,
    attachmentType: content.case === "file" ? content.value.messageType : undefined,
    reaction:
      content.case === "reaction"
        ? {
            targetId: content.value.messageId,
            type:
              ({ 1: "Hinge Like", 2: "Emoji" } as Record<number, string>)[content.value.type] ??
              content.value.type,
            action:
              ({ 1: "Added", 2: "Removed" } as Record<number, string>)[content.value.action] ??
              content.value.action,
            emoji: content.value.emoji || undefined,
          }
        : undefined,
  };
}
