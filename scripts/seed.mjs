// Seeds Firestore with pseudo data: users, 20 cars, saved cars and sample chats.
// Cars are unrated and share one created-at time, because that is all the app itself can create.
//
//   SEED_PASSWORD=<pick-one> node scripts/seed.mjs            write the data
//   SEED_PASSWORD=<pick-one> node scripts/seed.mjs --clean    remove it again
//   node scripts/seed.mjs --dry                               print what it would write, no network
//
// It uses the Firebase project in .env through the normal client SDK, so your
// Firestore rules still apply. Each pseudo user is a real Auth account
// (seed.*@carent-seed.test) and writes only its own documents. Safe to re-run:
// ids are fixed, so a second run overwrites instead of duplicating.
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const DRY = process.argv.includes("--dry");
const CLEAN = process.argv.includes("--clean");
const EMAIL_DOMAIN = "carent-seed.test";
const ID_PREFIX = "seed-car-";
const NOW = Date.now();
const ago = (days, hours = 0) => Timestamp.fromMillis(NOW - (days * 24 + hours) * 3600_000);

// ---------- Data ----------
const OWNERS = [
  ["marco", "Marco Pineda"],
  ["patricia", "Patricia Villanueva"],
  ["carlo", "Carlo Dizon"],
  ["elena", "Elena Santos"],
  ["roberto", "Roberto Kho"],
  ["david", "David Mendoza"],
];
const RENTERS = [
  ["bea", "Bea Alcantara"],
  ["joshua", "Joshua Tan"],
  ["mica", "Mica Reyes"],
];

// [model, price/day, type, transmission, fuel, seats, area, tag, description, status, owner index]
const CARS = [
  ["2023 Toyota Fortuner 2.8L", 3800, "suv", "automatic", "diesel", 7, "Cebu Business Park", "4x4", "Well-kept 4x4 SUV, great for family trips and mountain roads.", "available", 0],
  ["2022 Honda City RS Sedan", 1800, "sedan", "automatic", "gasoline", 5, "IT Park", "RS package", "Fuel-efficient city sedan with Apple CarPlay and a backup camera.", "available", 1],
  ["2021 Mitsubishi Montero Sport", 3200, "suv", "manual", "diesel", 7, "Mandaue City", "", "Diesel SUV with plenty of room for luggage.", "rented", 2],
  ["2024 Hyundai Staria Premium", 4500, "van", "automatic", "diesel", 10, "Lapu-Lapu / Mactan", "Captain seats", "Ten-seat van with captain seats, ideal for groups and airport runs.", "available", 3],
  ["2020 Suzuki Jimny AllGrip", 2400, "suv", "manual", "gasoline", 4, "IT Park", "Off-road ready", "Compact 4WD that handles rough roads and fits tight parking.", "available", 4],
  ["2023 Nissan Navara Pro-4X", 3000, "pickup", "automatic", "diesel", 5, "Cebu Business Park", "Full cargo bed", "Pickup with a full cargo bed for moving day or outdoor trips.", "available", 5],
  ["2019 Toyota Vios 1.3E", 1400, "sedan", "manual", "gasoline", 5, "Mandaue City", "", "Easy on gas and easy to park. A solid daily driver.", "available", 0],
  ["2022 Ford Everest Titanium", 3900, "suv", "automatic", "diesel", 7, "Other", "Panoramic roof", "Roomy and quiet on long drives, with a panoramic roof.", "rented", 1],
  ["2021 Toyota Hiace Commuter", 4200, "van", "manual", "diesel", 15, "Lapu-Lapu / Mactan", "15 seats", "Big group transport for tours, events and resort transfers.", "available", 2],
  ["2023 Mitsubishi Mirage G4", 1500, "sedan", "automatic", "gasoline", 5, "Cebu Business Park", "", "Budget sedan with a surprisingly big trunk.", "available", 3],
  ["2022 Toyota Hilux Conquest", 3300, "pickup", "automatic", "diesel", 5, "Mandaue City", "", "Tough pickup that handles rough roads and heavy loads.", "available", 4],
  ["2024 Toyota Raize 1.0 Turbo", 2200, "suv", "automatic", "gasoline", 5, "IT Park", "Turbo", "Small crossover that is fun to drive and cheap to run.", "available", 5],
  ["2020 Honda Civic RS Turbo", 2600, "sedan", "automatic", "gasoline", 5, "Cebu Business Park", "RS Turbo", "Sporty sedan with a sunroof and a smooth turbo engine.", "available", 0],
  ["2021 Nissan Urvan NV350", 3600, "van", "manual", "diesel", 12, "Mandaue City", "", "Spacious van for family reunions and airport pickups.", "available", 1],
  ["2023 Toyota Innova 2.8 V", 3100, "suv", "automatic", "diesel", 7, "Lapu-Lapu / Mactan", "7 seats", "Comfortable family MPV with rear air vents.", "available", 2],
  ["2022 Isuzu D-Max LS-E", 2900, "pickup", "automatic", "diesel", 5, "Other", "", "Reliable diesel pickup with a bed liner and tow bar.", "rented", 3],
  ["2024 Toyota Wigo 1.0 G", 1200, "sedan", "automatic", "gasoline", 5, "IT Park", "", "Tiny and cheap. Great for squeezing through city traffic.", "available", 4],
  ["2023 Kia Carnival EX", 4800, "van", "automatic", "diesel", 8, "Cebu Business Park", "Sliding doors", "Premium family van with power sliding doors and captain seats.", "available", 5],
  ["2021 Suzuki Ertiga GLX", 1900, "suv", "manual", "gasoline", 7, "Mandaue City", "", "Budget seven-seater for small groups and day trips.", "available", 0],
  ["2022 Mazda CX-5 Sport", 3400, "suv", "automatic", "gasoline", 5, "IT Park", "Leather seats", "Refined crossover with leather seats and a great sound system.", "available", 1],
];

// [car index, renter index, [[who ("r"enter | "o"wner), text], ...]]
const CHATS = [
  [0, 0, [["r", "Hi! Is the Fortuner free this weekend?"], ["o", "Hello Bea! Yes, it is. Pickup at Cebu Business Park works?"], ["r", "Perfect. Can I get it Friday evening?"]]],
  [3, 1, [["r", "Good day, can the Staria fit 9 people with luggage?"], ["o", "Yes, 10 seats and a big rear space."], ["r", "Great, I'll book it for Saturday."], ["o", "Sounds good. See you at Mactan."]]],
  [4, 2, [["r", "Is the Jimny okay on rough roads to Sagay?"], ["o", "Yes, it has 4WD and good ground clearance."]]],
  [1, 0, [["r", "Hi, do you accept same-day pickup?"], ["o", "Yes, message me an hour before."]]],
  [11, 1, [["r", "Does the Raize have a USB charger?"]]],
];

// ---------- Helpers ----------
const emailFor = (key) => `seed.${key}@${EMAIL_DOMAIN}`;
const carId = (i) => `${ID_PREFIX}${String(i + 1).padStart(2, "0")}`;
const ownerKey = (carIdx) => OWNERS[CARS[carIdx][10]][0];

function loadEnv() {
  const env = {};
  for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

// Photos come from the sample cars already in the repo, matched by car type.
function photoPools() {
  const text = readFileSync(new URL("../src/services/sampleCars.js", import.meta.url), "utf8");
  const base = text.match(/IMAGE_BASE = "([^"]+)"/)[1];
  const pools = {};
  for (const block of text.split(/\n\s*\{\s*\n\s*id: "car-/).slice(1)) {
    const photo = block.match(/photo_url: `\$\{IMAGE_BASE\}([^`]+)`/)?.[1];
    const type = block.match(/car_type: CAR_TYPE\.(\w+)/)?.[1]?.toLowerCase();
    if (photo && type) (pools[type] ??= []).push(base + photo);
  }
  return pools;
}

const pools = photoPools();
const pickPhoto = (type, n) => {
  const pool = pools[type]?.length ? pools[type] : Object.values(pools).flat();
  return pool[n % pool.length];
};

// Shaped exactly like createCar() in src/services/carService.js, so Firestore
// rules written for the app accept it: always created available, unrated, with a
// server timestamp. "Rented" cars are switched afterwards, like setCarStatus().
function carDoc(row, i, owner) {
  const [model, price, type, trans, fuel, seats, area, tag, description, , ownerIdx] = row;
  return {
    model,
    price_per_day: price,
    description,
    car_type: type,
    transmission: trans,
    fuel,
    seats,
    location: area,
    tag,
    photo_url: pickPhoto(type, i),
    status: "available",
    available_from: null,
    owner_id: owner.uid,
    owner_name: OWNERS[ownerIdx][1],
    avg_rating: null,
    rating_count: 0,
    created_at: serverTimestamp(),
  };
}

// ---------- Dry run ----------
if (DRY) {
  const messages = CHATS.reduce((n, c) => n + c[2].length, 0);
  console.log(`Would write ${OWNERS.length + RENTERS.length} users, ${CARS.length} cars, ${CHATS.length} chats (${messages} messages), ${RENTERS.length * 3} saved cars.`);
  console.log("Photos per car type:", Object.fromEntries(Object.entries(pools).map(([k, v]) => [k, v.length])));
  process.exit(0);
}

// ---------- Live run ----------
const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8) {
  console.error("Set SEED_PASSWORD (8+ characters) for the pseudo accounts, e.g.\n  SEED_PASSWORD=choose-something node scripts/seed.mjs");
  process.exit(1);
}

const env = loadEnv();
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);
console.log(`Project: ${env.VITE_FIREBASE_PROJECT_ID} (${CLEAN ? "cleaning" : "seeding"})`);

// setDoc that reports which document your rules refused.
async function put(ref, data) {
  try {
    await setDoc(ref, data);
  } catch (error) {
    error.message = `write to "${ref.path}" failed: ${error.message}`;
    throw error;
  }
}

// Signs in as the pseudo user, creating the account the first time.
async function signInAs([key, name], create = true) {
  const email = emailFor(key);
  try {
    return (await signInWithEmailAndPassword(auth, email, password)).user;
  } catch (error) {
    if (!create || !["auth/user-not-found", "auth/invalid-credential"].includes(error.code)) throw error;
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName: name });
    return user;
  }
}

// Deletes one document; a refusal is reported and skipped, not fatal.
async function del(ref) {
  try {
    await deleteDoc(ref);
    return true;
  } catch (error) {
    console.warn(`  skipped "${ref.path}": ${error.code ?? error.message}`);
    return false;
  }
}

// Runs a query; a refusal is reported and treated as "nothing found".
async function list(q, label) {
  try {
    return (await getDocs(q)).docs;
  } catch (error) {
    console.warn(`  could not read ${label}: ${error.code ?? error.message}`);
    return [];
  }
}

async function clean() {
  for (const entry of [...OWNERS, ...RENTERS]) {
    const user = await signInAs(entry, false).catch(() => null);
    if (!user) continue;
    console.log(`${entry[0]}:`);

    let skipped = 0;
    const track = async (ref) => ((await del(ref)) ? 0 : skipped++);

    for (const d of await list(query(collection(db, "cars"), where("owner_id", "==", user.uid)), "cars")) {
      if (d.id.startsWith(ID_PREFIX)) await track(d.ref);
    }

    // Same query the app uses for the inbox, so the rules accept it
    const chats = await list(
      query(collection(db, "conversations"), where("participants", "array-contains", user.uid)),
      "chats",
    );
    for (const chat of chats) {
      if (!chat.id.startsWith(ID_PREFIX)) continue;
      for (const m of await list(collection(db, "conversations", chat.id, "messages"), `messages of ${chat.id}`)) {
        await track(m.ref);
      }
      await track(chat.ref);
    }

    for (const f of await list(collection(db, "users", user.uid, "favorites"), "saved cars")) {
      if (f.id.startsWith(ID_PREFIX)) await track(f.ref);
    }

    if (skipped > 0) {
      console.warn(`  ${skipped} item(s) were refused by your rules, so the account and profile were kept.`);
      continue;
    }
    await track(doc(db, "users", user.uid));
    await deleteUser(user).then(
      () => console.log("  removed"),
      (e) => console.warn("  could not delete the login:", e.code),
    );
  }
  console.log("Done.");
}

async function seed() {
  const users = {}; // key -> { uid, name }

  // Owners: profile + their cars
  for (const entry of OWNERS) {
    const user = await signInAs(entry);
    users[entry[0]] = { uid: user.uid, name: entry[1] };
    await put(doc(db, "users", user.uid), { name: entry[1], email: user.email, created_at: serverTimestamp() });
    let count = 0;
    for (const [i, row] of CARS.entries()) {
      if (ownerKey(i) !== entry[0]) continue;
      const ref = doc(db, "cars", carId(i));
      await put(ref, carDoc(row, i, users[entry[0]]));
      if (row[9] === "rented") {
        await updateDoc(ref, { status: "rented", available_from: Timestamp.fromMillis(NOW + (3 + i) * 24 * 3600_000) });
      }
      count++;
    }
    console.log(`owner ${entry[0]}: profile + ${count} cars`);
  }

  // Renters: profile, saved cars, and their side of each chat
  const ownerReplies = []; // written later, signed in as the owner
  for (const [ri, entry] of RENTERS.entries()) {
    const user = await signInAs(entry);
    const me = { uid: user.uid, name: entry[1] };
    await put(doc(db, "users", me.uid), { name: me.name, email: user.email, created_at: serverTimestamp() });

    for (const i of [ri, ri + 4, ri + 9]) {
      await put(doc(db, "users", me.uid, "favorites", carId(i % CARS.length)), { saved_at: serverTimestamp() });
    }

    for (const [ci, [carIdx, renterIdx, lines]] of CHATS.entries()) {
      if (renterIdx !== ri) continue;
      const row = CARS[carIdx];
      const owner = users[ownerKey(carIdx)];
      const id = `${carId(carIdx)}_${me.uid}`;
      const stamp = (n) => ago(0, (CHATS.length - ci) * 5 + (lines.length - n));
      const [lastFrom, lastText] = lines[lines.length - 1];
      await put(doc(db, "conversations", id), {
        car_id: carId(carIdx),
        car_model: row[0],
        car_photo_url: pickPhoto(row[2], carIdx),
        car_price_per_day: row[1],
        owner_id: owner.uid,
        owner_name: owner.name,
        renter_id: me.uid,
        renter_name: me.name,
        participants: [owner.uid, me.uid],
        last_message: lastText,
        last_sender_id: lastFrom === "r" ? me.uid : owner.uid,
        last_message_at: stamp(lines.length),
        // The side that did not send the last message has one unread
        unread: { [owner.uid]: lastFrom === "r" ? 1 : 0, [me.uid]: lastFrom === "o" ? 1 : 0 },
        created_at: stamp(0),
      });
      for (const [n, [from, text]] of lines.entries()) {
        const ref = doc(db, "conversations", id, "messages", `m${String(n + 1).padStart(2, "0")}`);
        const msg = { sender_id: from === "r" ? me.uid : owner.uid, text, created_at: stamp(n + 1) };
        if (from === "r") await put(ref, msg);
        else ownerReplies.push([OWNERS.find((o) => o[0] === ownerKey(carIdx)), ref, msg]);
      }
      console.log(`renter ${entry[0]}: chat about "${row[0]}"`);
    }
  }

  for (const [ownerEntry, ref, msg] of ownerReplies) {
    await signInAs(ownerEntry);
    await put(ref, msg);
  }
  console.log(`Done: ${CARS.length} cars, ${OWNERS.length + RENTERS.length} users, ${CHATS.length} chats.`);
  console.log(`Log in to the app as seed.bea@${EMAIL_DOMAIN} with your SEED_PASSWORD to see the inbox and saved cars.`);
}

try {
  await (CLEAN ? clean() : seed());
  process.exit(0);
} catch (error) {
  console.error("\nSeed failed:", error.code ?? "", error.message);
  if (error.code === "permission-denied") console.error("Your Firestore rules rejected the write above. Send me that path, and the matching rule from Firebase Console > Firestore > Rules, and I'll adjust the script.");
  if (error.code === "auth/operation-not-allowed") console.error("Enable Email/Password sign-in in Firebase Console > Authentication.");
  process.exit(1);
}
