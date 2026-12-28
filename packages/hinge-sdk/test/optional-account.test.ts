import { expect, test } from "bun:test";
import spec from "../openapi/hinge.openapi.json";
import { HingeClient, presentPreferences } from "../src";
import { validate } from "../src/contracts";
import { session } from "./fixture";

test("every self-profile field and preference accepts omission and explicit null", () => {
  const profile =
    spec.paths["/user/v3"].get.responses[200].content["application/json"].schema.properties.profile;
  const preferences =
    spec.paths["/preference/v2/selected"].get.responses[200].content["application/json"].schema;
  for (const model of [
    profile,
    profile.properties.location,
    preferences,
    preferences.properties.dealbreakers,
  ]) {
    validate(model, {}, "empty account fields");
    for (const name of Object.keys(model.properties)) {
      validate(model, { [name]: null }, `nullable account field ${name}`);
    }
  }
});

test("self profiles allow partial attributes and locations but still bind the user", async () => {
  const base = { userId: session.auth.identityId, paused: false };
  const profile = {
    firstName: "Alex",
    lastName: null,
    location: { name: "Example", metroArea: null },
    hometown: { value: null, visible: false },
  };
  let response: unknown = { ...base, profile };
  const client = new HingeClient({ session, fetch: async () => Response.json(response) });
  try {
    const read = () => client.read("getSelfProfile");
    expect((await read()).data.profile).toEqual(profile);
    for (const invalid of [
      { profile, paused: false },
      { ...base, profile: null },
      { ...base, profile: { works: { visible: true, value: 3 } } },
      { ...base, profile: { educations: { visible: true, value: [4] } } },
    ]) {
      response = invalid;
      await expect(read()).rejects.toThrow("Invalid getSelfProfile response");
    }
  } finally {
    client.close();
  }
});

test("missing preference groups stay distinct from empty selections, false and zero", async () => {
  const preferences = {
    genderPreferences: null,
    genderedAgeRanges: { 0: { min: 21, max: 32 }, 1: null },
    dealbreakers: { drinking: false, genderedAge: { 1: null } },
    maxDistance: 0,
    datingIntentions: [],
    smoking: null,
  };
  let response: unknown = preferences;
  const client = new HingeClient({ session, fetch: async () => Response.json(response) });
  try {
    const read = () => client.read("getSelfPreferences");
    const presented = presentPreferences((await read()).data);
    expect(presented.interestedIn).toBeUndefined();
    expect(presented.datingIntentions).toEqual([]);
    expect(presented.ranges[0]?.age).toEqual({ min: 21, max: 32 });
    expect(presented.ranges[1]?.age).toBeNull();
    expect(presented.ranges[0]?.heightCm).toBeUndefined();
    expect(presented.distance.value).toBe(0);
    expect(presented.dealbreakers?.drinking).toBe(false);
    for (const invalid of [
      { drinking: ["yes"] },
      { genderedAgeRanges: { 0: { min: 21 } } },
      { dealbreakers: { drinking: 1 } },
    ]) {
      response = invalid;
      await expect(read()).rejects.toThrow("Invalid getSelfPreferences response");
    }
  } finally {
    client.close();
  }
});

test("account reads allow absent subscription and optional settings", async () => {
  const client = new HingeClient({
    session,
    fetch: async (url) =>
      Response.json(
        new URL(String(url)).pathname === "/store/v2/account"
          ? { account: { previousSubscriber: false }, subscription: null }
          : { isSmartPhotoOptIn: null },
      ),
  });
  try {
    expect((await client.read("getAccountInfo")).data.subscription).toBeNull();
    expect((await client.read("getContentSettings")).data.isSmartPhotoOptIn).toBeNull();
  } finally {
    client.close();
  }
});
