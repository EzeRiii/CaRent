import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { friendlyMessage } from "../utils/errors";

const CARS = "cars";
const RATINGS = "ratings";
const RATINGS_FETCH_LIMIT = 50;
const FALLBACK_NAME = "CaRent user";
const LOAD_ERROR = "Couldn't load ratings. Please try again.";
const SAVE_ERROR = "Couldn't save your rating. Please try again.";
const REMOVE_ERROR = "Couldn't remove your rating. Please try again.";
const CAR_GONE_ERROR = "This listing is no longer available.";

function toDate(value) {
  return typeof value?.toDate === "function" ? value.toDate() : (value ?? null);
}

function toRating(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id, // the renter's uid
    author_name: data.author_name,
    stars: data.stars,
    comment: data.comment ?? "",
    created_at: toDate(data.created_at),
  };
}

// The car's stored average and count give back the running total of stars
function readTotals(car) {
  const count = car.rating_count ?? 0;
  return { count, sum: Math.round((car.avg_rating ?? 0) * count) };
}

// Newest first, up to 50
export async function getRatings(carId) {
  try {
    const snapshot = await getDocs(
      query(collection(db, CARS, carId, RATINGS), limit(RATINGS_FETCH_LIMIT)),
    );
    return snapshot.docs
      .map(toRating)
      .sort(
        (a, b) =>
          (b.created_at?.getTime() ?? 0) - (a.created_at?.getTime() ?? 0),
      );
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(LOAD_ERROR, error), { cause: error });
  }
}

// Saves a new rating or edits the user's old one, and updates the car's average
// and count in the same transaction. user: { uid, name }. Returns the new
// { avg_rating, rating_count }.
export async function saveRating(carId, user, { stars, comment }) {
  const carRef = doc(db, CARS, carId);
  const ratingRef = doc(db, CARS, carId, RATINGS, user.uid);

  try {
    return await runTransaction(db, async (tx) => {
      const [carSnap, ratingSnap] = await Promise.all([
        tx.get(carRef),
        tx.get(ratingRef),
      ]);
      if (!carSnap.exists()) throw new Error(CAR_GONE_ERROR);

      const { count, sum } = readTotals(carSnap.data());
      const fields = {
        stars,
        comment: comment.trim(),
        author_name: user.name?.trim() || FALLBACK_NAME,
      };

      let newSum;
      let newCount;
      if (ratingSnap.exists()) {
        // Editing: the count stays, the total changes by the difference
        newSum = sum - ratingSnap.data().stars + stars;
        newCount = count;
        tx.update(ratingRef, { ...fields, updated_at: serverTimestamp() });
      } else {
        newSum = sum + stars;
        newCount = count + 1;
        tx.set(ratingRef, { ...fields, created_at: serverTimestamp() });
      }

      const summary = {
        avg_rating: newSum / newCount,
        rating_count: newCount,
      };
      tx.update(carRef, summary);
      return summary;
    });
  } catch (error) {
    if (error.message === CAR_GONE_ERROR) throw error;
    console.error(error);
    throw new Error(friendlyMessage(SAVE_ERROR, error), { cause: error });
  }
}

// Deletes the user's rating and updates the car's average and count.
// Returns the new { avg_rating, rating_count }.
export async function removeRating(carId, uid) {
  const carRef = doc(db, CARS, carId);
  const ratingRef = doc(db, CARS, carId, RATINGS, uid);

  try {
    return await runTransaction(db, async (tx) => {
      const [carSnap, ratingSnap] = await Promise.all([
        tx.get(carRef),
        tx.get(ratingRef),
      ]);
      if (!carSnap.exists()) throw new Error(CAR_GONE_ERROR);

      const car = carSnap.data();
      if (!ratingSnap.exists()) {
        // Nothing to remove: hand back what is stored
        return {
          avg_rating: car.avg_rating ?? null,
          rating_count: car.rating_count ?? 0,
        };
      }

      const { count, sum } = readTotals(car);
      const newCount = Math.max(count - 1, 0);
      const newSum = sum - ratingSnap.data().stars;
      const summary = {
        avg_rating: newCount > 0 ? newSum / newCount : null,
        rating_count: newCount,
      };

      tx.delete(ratingRef);
      tx.update(carRef, summary);
      return summary;
    });
  } catch (error) {
    if (error.message === CAR_GONE_ERROR) throw error;
    console.error(error);
    throw new Error(friendlyMessage(REMOVE_ERROR, error), { cause: error });
  }
}