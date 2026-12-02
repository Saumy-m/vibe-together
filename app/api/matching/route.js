// import { NextResponse } from "next/server";
// // import { connectToDatabase } from "@/lib/mongodb";
// // import User from "@/model/user";
// import {createClient} from "@/lib/supabase/server";
// import { getSupabaseAdmin } from "@/lib/supabase/admin";

// // ─── LOCATION NORMALIZER ─────────────────────────────────────
// // Your schema stores coordinates in location_address jsonb format: {"type": "Point", "coordinates": [longitude, latitude]}
// // The matching algorithm needs: { lat, lon }
// function normalizeLocation(user) {
//   if (
//     user.location_address?.coordinates?.length === 2 &&
//     typeof user.location_address.coordinates[0] === "number" &&
//     typeof user.location_address.coordinates[1] === "number"
//   ) {
//     // set of coordinates {lon, lat} for matching algorithm
//     return {
//       lon: user.location_address.coordinates[0], // GeoJSON is [lon, lat]
//       lat: user.location_address.coordinates[1],
//     };
//   }
//   return null;
// }

// // ─── PURE FUNCTIONS ──────────────────────────────────────────

// // extraxts the interests from the user profile and returns the array
// function extractInterests(interestsString) {
//   if (!interestsString || !Array.isArray(interestsString)) {
//     return [];
//   }
//   return interestsString;
// }

// // extracts common activities from target user and current users interest arrays
// function getCommonInterests(userInterests, targetInterests) {
//   return userInterests.filter((interest) => targetInterests.includes(interest));
// }

// // calculates match percentage based on the number of common interests and the total number of interests of the user with fewer interests
// function calculateMatchPercentage(userInterests, targetInterests, commonInterests) {
//   if (!userInterests.length) return 0;
//   else if(targetInterests.length > userInterests.length) return Math.round((commonInterests.length / targetInterests.length) * 100);
//   return Math.round((commonInterests.length / userInterests.length) * 100);
// }

// // calculates distance between the location coordinates of the the current user and the target user using the Haversine formula
// function calculateDistance(lat1, lon1, lat2, lon2) {
//   const R = 6371;
//   const dLat = ((lat2 - lat1) * Math.PI) / 180;
//   const dLon = ((lon2 - lon1) * Math.PI) / 180;

//   const a =
//     Math.sin(dLat / 2) ** 2 +
//     Math.cos((lat1 * Math.PI) / 180) *
//       Math.cos((lat2 * Math.PI) / 180) *
//       Math.sin(dLon / 2) ** 2;

//   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//   return R * c;
// }

// // returns a boolean to categorize virtual or in-person matches based on the calculated distance
// function isNearby(distanceKm, maxDistanceKm = 50) {
//   return distanceKm <= maxDistanceKm;
// }

// // set of online to activities to categorize virtual matches based on common interests
// const ONLINE_INTERESTS = new Set([
//   "movies", "music", "gaming", "video gaming", "anime", "streaming",
//   "reading", "coding", "digital art", "art", "podcasts", "youtube",
//   "netflix", "tv shows", "films", "series",
// ]);

// // extracts common interest from current user and target users insterest arrays for online activities
// function getOnlineCommonInterests(commonInterests) {
//   return commonInterests.filter((interest) => ONLINE_INTERESTS.has(interest));
// }

// // calculates bonus points for matching algorithm  if enery levels match
// function getEnergyBonus(userEnergy, targetEnergy) {
//   if (!userEnergy || !targetEnergy) return 0;
//   return userEnergy === targetEnergy ? 5 : 0;
// }

// // classigies matches based on the pure functions defined above
// function classifyMatches(currentUser, potentialMatches, options = {}) {
//   const { maxDistanceKm = 50 } = options;

//   //stores current users interests in an array for comparison with potential matches
//   const currentUserInterests = extractInterests(currentUser.interests);

//   const nearbyMatches = [];
//   const onlineMatches = [];

//   //loops through every user ib the database confirming they are authorized
//   for (const match of potentialMatches) {
//     // variables required for confirming a match between 2 peoples interests and personlity
//     const targetInterests = extractInterests(match.interests);
//     const commonInterests = getCommonInterests(currentUserInterests, targetInterests);
//     const matchPercentage = calculateMatchPercentage(currentUserInterests, targetInterests, commonInterests);
//     const onlineCommonInterests = getOnlineCommonInterests(commonInterests);
//     const energyBonus = getEnergyBonus(currentUser.energy_level, match.energy_level);

//     // variable to store distance between current user and potential match, if both have location data
//     let distanceKm = null;
//     if (
//       currentUser.location && match.location &&
//       typeof currentUser.latitude === "number" &&
//       typeof currentUser.longitude === "number" &&
//       typeof match.latitude === "number" &&
//       typeof match.longitude === "number"
//     ) {
//       distanceKm = calculateDistance(
//         currentUser.latitude,
//         currentUser.longitude,
//         match.latitude,
//         match.longitude
//       );
//     }

//     // uses distance to categorize matches as nearby or online based on the max distance set by the user
//     const nearby = isNearby(distanceKm, maxDistanceKm);

//     // creates a base match object with all the relevant data for the match
//     const baseMatch = {
//       _id: match._id,
//       name: match.name,
//       bio: match.bio || "",
//       interests: match.interests || "",
//       location: match.location || null,
//       energyLevel: match.energy_level || "",
//       profilePhoto: match.profile_photo || "",
//       matchPercentage,
//       commonInterests,
//       onlineCommonInterests,
//       nearby,
//       distanceKm: distanceKm !== null ? Math.round(distanceKm) : null,
//       finalScore: matchPercentage + energyBonus,
//     };

//     // checks for match percent if matched user is nearby and matches the current users interests sufficiently
//     if (nearby && matchPercentage >= 60) {
//       nearbyMatches.push({ ...baseMatch, matchType: "nearby" });
//       continue;
//     }

//     // checks if the matched user is online and matches the current users interests sufficiently
//     if (matchPercentage >= 30 && onlineCommonInterests.length > 0) {
//       onlineMatches.push({ ...baseMatch, matchType: "online" });
//     }
//   }
//   // sorts the matches based on the final score of the match, which is a combination of match percentage and energy level bonus
//   nearbyMatches.sort((a, b) => b.finalScore - a.finalScore);
//   onlineMatches.sort((a, b) => b.finalScore - a.finalScore);

//   return { nearbyMatches, onlineMatches };
// }

// // ─── HELPER: normalize a raw Mongoose user doc ───────────────
// // normalizes users location data to be compatible with the matching algorithm, which requires { lat, lon } format instead of GeoJSON format
// function normalizeUser(userDoc) {
//   const user = userDoc.toObject ? userDoc.toObject() : userDoc;
//   return {
//     ...user,
//     location: normalizeLocation(user),
//   };
// }

// // ─── POST HANDLER ────────────────────────────────────────────
// //
// export async function POST(req) {
//   try {
//     //const { email, maxDistanceKm } = await req.json();
//     const { searchParams } = new URL(req.url);
//     const email = searchParams.get("email");
//     const maxDistanceKm = Number(searchParams.get("maxDistanceKm")) || 50;
//     // if (!email) {
//     //   return NextResponse.json(
//     //     { message: "Email is required" },
//     //     { status: 400 }
//     //   );
//     // }
//     const supabase = createClient();

//     const { data: authData, error: authErr } = await supabase.auth.getUser();
//     if (authErr || !authData?.user) {
//       return NextResponse.json({ message: "Unauthorized access" }, { status: 401 });
//     }
    
    
//     // await connectToDatabase();
//     // const currentUserDoc = await User.findOne({ email });
    

//     // if (!currentUserDoc) {
//     //   return NextResponse.json(
//     //     { message: "User not found" },
//     //     { status: 404 }
//     //   );
//     // }
//     const userId = authData.user.id;

//     const { data: profileRecord, error: profileErr } = await supabase
//       .from("profiles")
//       .select("*")
//       .eq("id", userId)
//       .single();

//     if (profileErr || !profileRecord) {
//       return NextResponse.json({ message: "Profile not found" }, { status: 404 });
//     }


//     // const potentialMatchDocs = await User.find(
//     //   { email: { $ne: email } },
//     //   "-password"
//     // );
//     const admin = getSupabaseAdmin();
//     const { data: potentialMatchRecords, error: matchesErr } = await supabase
//       .from("profiles")
//       .select("*")
//       .neq("id", userId);

//     if (matchesErr) {
//       return NextResponse.json({ message: "Error loading candidate profiles" }, { status: 500 });
//     }


//     // Normalize both current user and all matches before classifying
//     // const currentUser = normalizeUser(currentUserDoc);
//     // const potentialMatches = potentialMatchDocs.map(normalizeUser);
//     const currentUser = normalizeUser(profileRecord);
//     const potentialMatches = potentialMatchRecords.map(normalizeUser);

//     const { nearbyMatches, onlineMatches } = classifyMatches(
//       currentUser,
//       potentialMatches,
//       { maxDistanceKm: Number(maxDistanceKm) || 50 }
//     );

//     return NextResponse.json(
//       {
//         message: "Matches retrieved successfully",
//         currentUserProfile: {
//           name: currentUser.name,
//           interests: currentUser.interests,
//           location: currentUser.location,
//           energyLevel: currentUser.energyLevel,
//         },
//         nearbyCount: nearbyMatches.length,
//         onlineCount: onlineMatches.length,
//         nearbyMatches: nearbyMatches.slice(0, 10),
//         onlineMatches: onlineMatches.slice(0, 10),
//         timestamp: new Date().toISOString(),
//       },
//       { status: 200 }
//     );
//   } catch (error) {
//     console.error("Matching error:", error);
//     return NextResponse.json(
//       { message: "Server error", error: error.message },
//       { status: 500 }
//     );
//   }
// }

// // ─── GET HANDLER ─────────────────────────────────────────────
// export async function GET(req) {
//   try {
//     const { searchParams } = new URL(req.url);
//     // const email = searchParams.get("email");
//     const maxDistanceKm = Number(searchParams.get("maxDistanceKm")) || 50;

//     const supabase = createClient();

//     // await connectToDatabase();
//     // const currentUserDoc = await User.findOne({ email });

//     // if (!currentUserDoc) {
//     //   return NextResponse.json(
//     //     { message: "User not found" },
//     //     { status: 404 }
//     //   );
//     // }
//     const { data: authData, error: authErr } = await supabase.auth.getUser();
//     if (authErr || !authData?.user) {
//       return NextResponse.json({ message: "Unauthorized access" }, { status: 401 });
//     }

//     const userId = authData.user.id;

//     const { data: profileRecord, error: profileErr } = await supabase
//       .from("profiles")
//       .select("*")
//       .eq("id", userId)
//       .single();

//     if (profileErr || !profileRecord) {
//       return NextResponse.json({ message: "Profile not found" }, { status: 404 });
//     }


//     // const potentialMatchDocs = await User.find(
//     //   { email: { $ne: email } },
//     //   "-password"
//     // );

//     const { data: potentialMatchRecords, error: matchesErr } = await supabase
//       .from("profiles")
//       .select("*")
//       .neq("id", userId);

//     if (matchesErr) {
//       return NextResponse.json({ message: "Error loading candidate profiles" }, { status: 500 });
//     }

//     // Normalize both current user and all matches before classifying
//     // const currentUser = normalizeUser(currentUserDoc);
//     // const potentialMatches = potentialMatchDocs.map(normalizeUser);
//     const currentUser = normalizeUser(profileRecord);
//     const potentialMatches = potentialMatchRecords.map(normalizeUser);

//     const { nearbyMatches, onlineMatches } = classifyMatches(
//       currentUser,
//       potentialMatches,
//       { maxDistanceKm }
//     );

//     return NextResponse.json(
//       {
//         message: "Matches retrieved successfully",
//         nearbyCount: nearbyMatches.length,
//         onlineCount: onlineMatches.length,
//         nearbyMatches: nearbyMatches.slice(0, 10),
//         onlineMatches: onlineMatches.slice(0, 10),
//         timestamp: new Date().toISOString(),
//       },
//       { status: 200 }
//     );
//   } catch (error) {
//     console.error("Matching error:", error);
//     return NextResponse.json(
//       { message: "Server error", error: error.message },
//       { status: 500 }
//     );
//   }
// }
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server"; // cookie-based client: identifies the caller
import { getSupabaseAdmin } from "@/lib/supabase/admin"; // secret-key client: bypasses RLS

// ─── COLUMNS ─────────────────────────────────────────────────
// Safe to send to the browser.
const PUBLIC_COLUMNS = "id, name, bio, interests, energy_level, profile_photo, location";
// Used only on the server for distance; stripped before responding.
const PRIVATE_GEO_COLUMNS = "latitude, longitude, location_address";

const DEFAULT_MAX_DISTANCE_KM = 50;
const MAX_ALLOWED_DISTANCE_KM = 500;

// ─── LOCATION ────────────────────────────────────────────────
// Prefers the latitude/longitude columns; falls back to the GeoJSON in
// location_address ({ type: "Point", coordinates: [lon, lat] }).
function getCoordinates(profile) {
  if (typeof profile.latitude === "number" && typeof profile.longitude === "number") {
    return { lat: profile.latitude, lon: profile.longitude };
  }

  const coords = profile.location_address?.coordinates;
  if (
    Array.isArray(coords) &&
    coords.length === 2 &&
    typeof coords[0] === "number" &&
    typeof coords[1] === "number"
  ) {
    return { lat: coords[1], lon: coords[0] }; // GeoJSON is [lon, lat]
  }

  return null;
}

// Haversine distance in km
function calculateDistance(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// ─── INTERESTS ───────────────────────────────────────────────
const ONLINE_INTERESTS = new Set([
  "movies", "music", "gaming", "video gaming", "anime", "streaming",
  "reading", "coding", "digital art", "art", "podcasts", "youtube",
  "netflix", "tv shows", "films", "series",
]);

// interests is a text[] column; lowercase + trim so "Music" matches "music"
function normalizeInterests(interests) {
  if (!Array.isArray(interests)) return [];
  return [
    ...new Set(
      interests
        .filter((i) => typeof i === "string")
        .map((i) => i.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

function getCommonInterests(userInterests, targetInterests) {
  const target = new Set(targetInterests);
  return userInterests.filter((i) => target.has(i));
}

// Common interests divided by the LARGER of the two lists
// (same behaviour as your original code).
function calculateMatchPercentage(userInterests, targetInterests, commonInterests) {
  const denominator = Math.max(userInterests.length, targetInterests.length);
  if (!userInterests.length || !denominator) return 0;
  return Math.round((commonInterests.length / denominator) * 100);
}

function getEnergyBonus(userEnergy, targetEnergy) {
  if (!userEnergy || !targetEnergy) return 0;
  return userEnergy === targetEnergy ? 5 : 0;
}

// ─── MATCHING ────────────────────────────────────────────────
function classifyMatches(currentUser, candidates, maxDistanceKm) {
  const userInterests = normalizeInterests(currentUser.interests);
  const userCoords = getCoordinates(currentUser);

  const nearbyMatches = [];
  const onlineMatches = [];

  for (const candidate of candidates) {
    const targetInterests = normalizeInterests(candidate.interests);
    const commonInterests = getCommonInterests(userInterests, targetInterests);
    const matchPercentage = calculateMatchPercentage(userInterests, targetInterests, commonInterests);
    const onlineCommonInterests = commonInterests.filter((i) => ONLINE_INTERESTS.has(i));
    const energyBonus = getEnergyBonus(currentUser.energy_level, candidate.energy_level);

    const candidateCoords = getCoordinates(candidate);
    const distanceKm =
      userCoords && candidateCoords ? calculateDistance(userCoords, candidateCoords) : null;

    // Missing location => not nearby (null <= 50 is TRUE in JS, so check explicitly)
    const nearby = distanceKm !== null && distanceKm <= maxDistanceKm;

    // Only public fields leave the server — no latitude/longitude/location_address
    const publicMatch = {
      id: candidate.id,
      name: candidate.name,
      bio: candidate.bio || "",
      interests: candidate.interests || [],
      location: candidate.location || null, // the text column, e.g. "Ottawa, ON"
      energyLevel: candidate.energy_level || "",
      profilePhoto: candidate.profile_photo || "",
      matchPercentage,
      commonInterests,
      onlineCommonInterests,
      nearby,
      // Rounded so exact position can't be worked out from repeated requests
      distanceKm: distanceKm !== null ? Math.max(1, Math.round(distanceKm)) : null,
      finalScore: matchPercentage + energyBonus,
    };

    if (nearby && matchPercentage >= 60) {
      nearbyMatches.push({ ...publicMatch, matchType: "nearby" });
    } else if (matchPercentage >= 30 && onlineCommonInterests.length > 0) {
      onlineMatches.push({ ...publicMatch, matchType: "online" });
    }
  }

  nearbyMatches.sort((a, b) => b.finalScore - a.finalScore);
  onlineMatches.sort((a, b) => b.finalScore - a.finalScore);

  return { nearbyMatches, onlineMatches };
}

// ─── HANDLER (shared by GET and POST) ────────────────────────
async function handleMatches(req) {
  try {
    const { searchParams } = new URL(req.url);
    const requested = Number(searchParams.get("maxDistanceKm")) || DEFAULT_MAX_DISTANCE_KM;
    const maxDistanceKm = Math.min(Math.max(requested, 1), MAX_ALLOWED_DISTANCE_KM);

    // 1. Identify the caller from their session cookie (RLS-respecting client).
    //    Never trust an email/id from the query string for this.
    const supabase = await createClient(); // `await` is harmless if your createClient is sync
    const { data: authData, error: authErr } = await supabase.auth.getUser();
    const user = authData?.user;
    if (authErr || !user) {
      return NextResponse.json({ message: "Unauthorized access" }, { status: 401 });
    }

    // 2. Only AFTER auth succeeds, use the admin client to read every profile.
    const admin = getSupabaseAdmin();
    const { data: profiles, error: profilesErr } = await admin
      .from("profiles")
      .select(`${PUBLIC_COLUMNS}, ${PRIVATE_GEO_COLUMNS}`);

    if (profilesErr) {
      console.error("Error loading profiles:", profilesErr);
      return NextResponse.json({ message: "Error loading candidate profiles" }, { status: 500 });
    }

    const currentUser = profiles.find((p) => p.id === user.id);
    if (!currentUser) {
      return NextResponse.json({ message: "Profile not found" }, { status: 404 });
    }
    const candidates = profiles.filter((p) => p.id !== user.id);

    const { nearbyMatches, onlineMatches } = classifyMatches(currentUser, candidates, maxDistanceKm);

    return NextResponse.json(
      {
        message: "Matches retrieved successfully",
        currentUserProfile: {
          name: currentUser.name,
          interests: currentUser.interests || [],
          location: currentUser.location || null,
          energyLevel: currentUser.energy_level || "",
          hasCoordinates: getCoordinates(currentUser) !== null,
        },
        maxDistanceKm,
        nearbyCount: nearbyMatches.length,
        onlineCount: onlineMatches.length,
        nearbyMatches: nearbyMatches.slice(0, 10),
        onlineMatches: onlineMatches.slice(0, 10),
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Matching error:", error);
    // Don't send error.message to the client; it can leak internals
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function GET(req) {
  return handleMatches(req);
}

export async function POST(req) {
  return handleMatches(req);
}