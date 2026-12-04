---

name: hinge-profile-coach
description: Review the user's own Hinge profile, improve prompt answers in their voice, and help choose and order profile photos they share.
---

# Hinge profile coach

## Work from what a match can see

Use `list_profile_prompts` for the current answers. Use profile screenshots for the exact prompt questions and the numbered photos the user shares for visual feedback. `get_self_profile` can help check basic details and whether the account is paused. If only part of the profile is available, give a useful review of that part and ask for the missing view only when it would change the recommendation.

Use [Hinge safe use](../hinge-safe-use/SKILL.md) for account reads and [Write Like Me](../write-like-me/SKILL.md) before suggesting wording. Keep the user's stated dating goals, preferences, and privacy choices intact.

## Review the first impression and the rest of the profile

Start with the lead photo and the first prompt someone can see. Say what those cards convey, with evidence. Then look at the rest to see which cards add a new side of the user or an easy conversation. If several cards make the same point, keep the strongest example and use a different part of their life for the next card. Preserve what already works.

### Prompts

- Read the prompt and answer as a pair. Check that the answer makes sense with the actual question and sounds like the user when read aloud.
- For a broad claim like “I love food,” look for one real habit, opinion, or small story they have supplied. If the evidence supports no specific rewrite, ask one concrete question about the habit before supplying the missing detail.
- Show what a match could respond to. A detail can invite a reply on its own. Let an existing joke or sincere answer stand when it already gives a clear picture of the person. Keep different answers useful in different ways, such as a glimpse of daily life, something playful, or a way the user would actually enjoy spending time together.
- Give the finished answer with its prompt label. Preserve genuine interests, important qualifiers, and any stated relationship intention. If the user shares Hinge's own Prompt Feedback, use it as one input alongside the exact answer and the rest of the profile.

### Photos

- Identify each photo by its slot or a visible detail. Pick a lead where the user is easy to recognize at profile size. Compare face visibility, crop, light, expression, and clarity in the actual images. Give a provisional order from descriptions when useful. Request the image or ask which person is the user when that would change your recommendation.
- Order remaining photos by what they contribute. Use variety in setting, activity, and framing where it represents the user. If two photos add the same information, keep the clearer one. A strong activity shot can sit later when its context is easier to appreciate than its face is to recognize.
- Give one concrete replacement or reshoot if the current set has a gap. Base feedback on the image and the user's goals. Leave choices about identity and appearance to the user. If Top Photo is enabled, tell the user Hinge can change the displayed lead and give your recommended manual order.

## Give an edit the user can make

Start with the main thing to keep and the highest-impact change. For a whole-profile review, include the suggested lead and order if enough photos were shared, and quote only the prompt answers worth rewriting. When the user asks about few matches, distinguish the profile's visible presentation from reach or account activity. Treat the recommendation as an editorial judgment, with match outcomes dependent on more than the materials reviewed. If the user asks to apply the exact rewrite, use `update_profile_prompt` with the current prompt ID and answer.

For example, if a user shares two hiking photos, one with a clear solo crop and one with the user small in a group, use the solo photo first if it is the clearest lead. Keep the group photo later only if it adds something beyond the hike. If the answer “I’m into cooking” can use the user's own detail about making lemon pasta on Sundays, “lemon pasta on Sundays” gives a match a recognizable thing to ask about.

[Hinge’s profile guide](https://hinge.co/newsroom/profile-refresh-guide) · [Prompt Feedback](https://help.hinge.co/hc/en-us/articles/30558825479315-How-Prompt-Feedback-Works) · [Top Photo](https://help.hinge.co/hc/en-us/articles/26558052212627-What-is-Top-Photo) · [Profile-text originality study](https://doi.org/10.1371/journal.pone.0274860) · [Photo-selection study](https://doi.org/10.1186/s41235-017-0058-3)
