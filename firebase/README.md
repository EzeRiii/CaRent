# Firebase rules and clean-up

## The rules in this folder

`firestore.rules` and `storage.rules` are **reference rules**. They were written from what the
app code reads and writes, so they show what each feature needs. They are **not a copy of the
live rules**, and they have not been run against the Firebase emulator.

Before publishing either file:

1. Open the live rules in the Firebase console (Firestore Database, Rules; Storage, Rules) and
   compare. Keep anything the live rules do that these don't.
2. Paste the new rules into the Rules Playground and try the cases below.
3. Publish. The Storage rule for chat files reads Firestore, so the console may ask you to
   allow Storage to read Firestore. Say yes.

## What the app needs from the rules

| Feature | Needs |
|---|---|
| Chat files | Storage: `chat-attachments/{conversationId}/{uid}/{file}` readable only by the two people in that chat. Firestore: messages may carry `attachment` `{ path, name, type, size }` and an empty `text` when there is a file |
| "Is typing" | Firestore: a chat participant may update `typing` on the conversation |
| Bookings | Firestore: `bookings/{id}`, readable by both people in it; the renter creates it as `pending`; the status then moves only `pending → accepted / declined` (owner), `pending → cancelled` (renter), `accepted → cancelled` or `accepted → completed` (either; "completed" means the car is back and lets the renter rate it) |
| Account verification | Firestore: `verifications/{uid}`, readable and writable only by that member, who may only set a document to `pending`. Storage: `verifications/{uid}/{file}` (photo or PDF, under 5 MB), readable only by that member |
| Ratings | Firestore: signed-in users may change only `avg_rating` and `rating_count` on a car (the rating transaction does this) |

## Rules Playground checks

- A guest reads `cars/{id}` and `users/{id}`: allowed. A guest reads a booking or a chat: denied.
- A stranger reads `chat-attachments/{chat}/{uid}/file`: denied. Either person in the chat: allowed.
- The renter creates a booking with `status: 'accepted'`: denied.
- The renter accepts their own request: denied. The owner does: allowed.
- Either person moves an accepted booking to `completed`: allowed. Moving a `pending` booking straight to `completed`: denied.
- Anyone edits a booking's `total`: denied.
- A member writes `verifications/{their uid}` with `government_id.status: 'verified'`: denied. With `'pending'` and a path under `verifications/{their uid}/`: allowed. Another member reads it: denied.

## Reviewing verification documents

There is no admin screen yet. To review a member:

1. Storage: open `verifications/{uid}/` and look at the files.
2. Firestore: open `verifications/{uid}`. In the `government_id` or `drivers_license` map:
   - to approve, set `status` to `verified` and add `reviewed_at` (timestamp);
   - to turn it down, set `status` to `rejected` and add `note` (string), which the member sees,
     for example "The photo is blurry. Please upload a clearer one."

The member's Settings page updates straight away. A member can replace a document that is in
review or rejected, which puts it back to `pending`; a verified one can't be replaced.

## Known limits

- Verification isn't required to book yet, and other people can't see whether you're verified:
  that needs a field only an admin or a Cloud Function can write.
- The rule that a renter must have a finished trip before rating is only checked in the app. A trip counts as finished when its return date has passed or either person marked it returned.
- Download links for old chat files (sent before files moved under the conversation) are still
  public to anyone who has the link.
- `users/{uid}` is public and no longer holds the email (it comes from Firebase Auth). Older
  documents lose their `email` field the next time that person opens the app; to clean the
  rest now, delete the `email` field from each `users` document in the console. It also holds
  `chat_privacy` (`show_seen`, `show_typing`) from Settings: the app reads the other person's
  choice from there, so it has to stay readable. The existing `users` rule already allows it.
- Two owners accepting overlapping dates at the same instant can both succeed: the overlap check
  runs in the app, not in a transaction.

## Removing the seed data

`npm run seed -- --clean` removes the cars, but the rules stop it deleting the rest. Delete the
remainder by hand in the Firebase console:

1. **Authentication, Users:** delete every account whose email ends in `@carent-seed.test`.
2. **Firestore, `users`:** delete the documents of those accounts (same emails).
3. **Firestore, `conversations`:** delete the chats the seed accounts are in, and the `messages`
   inside each (the console's "Delete all subcollections" option does both).
