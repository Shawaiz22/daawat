import crypto from "node:crypto";
import { ObjectId } from "mongodb";
import { ensureIndexes, getDb } from "./db";
import type { PatternId, ThemeId } from "./themes";
import type { DishCategory } from "./validators";

export type MemberRole = "host" | "guest";
export type MemberStatus = "requested" | "approved" | "rejected" | "removed";

export interface PartyDoc {
  _id: ObjectId;
  hostId: string;
  name: string;
  startsAt: Date;
  venue: string;
  note: string;
  themeId: ThemeId;
  patternId: PatternId;
  inviteCode: string;
  joiningOpen: boolean;
  calledOffAt?: Date | null;
  createdAt: Date;
}

export interface MembershipDoc {
  _id: ObjectId;
  partyId: string;
  userId: string;
  role: MemberRole;
  status: MemberStatus;
  passToken: string;
  checkedInAt: Date | null;
  dishName: string;
  dishCategory: DishCategory;
  dishNote: string;
  cardTitle: string;
  stickers: Array<{ emoji: string; x: number; y: number }>;
  consentAt: Date;
  createdAt: Date;
}

export function generateRandomToken(bytes = 16): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export interface PartyListItem {
  id: string;
  name: string;
  startsAt: string;
  themeId: ThemeId;
  patternId: PatternId;
  role: MemberRole;
  status: MemberStatus;
  inviteCode: string;
  joiningOpen: boolean;
  calledOffAt: string | null;
  /** Only populated for host or approved guest */
  venue: string | null;
}

/**
 * Lists parties split into Hosting and Attending for the signed-in user.
 * Venue is stripped unless the user is host or approved.
 */
export async function getUserParties(userId: string): Promise<{
  hosting: PartyListItem[];
  attending: PartyListItem[];
  upcoming: PartyListItem[];
}> {
  await ensureIndexes();
  const db = await getDb();

  const memberships = await db
    .collection<MembershipDoc>("memberships")
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();

  if (memberships.length === 0) {
    return { hosting: [], attending: [], upcoming: [] };
  }

  const partyIds = memberships
    .map((m) => m.partyId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const parties = await db
    .collection<PartyDoc>("parties")
    .find({ _id: { $in: partyIds } })
    .toArray();

  const partyMap = new Map(parties.map((p) => [p._id.toString(), p]));

  const hosting: PartyListItem[] = [];
  const attending: PartyListItem[] = [];

  for (const m of memberships) {
    const party = partyMap.get(m.partyId);
    if (!party) continue;

    const canSeeVenue = m.role === "host" || m.status === "approved";
    const item: PartyListItem = {
      id: party._id.toString(),
      name: party.name,
      startsAt: party.startsAt.toISOString(),
      themeId: party.themeId,
      patternId: party.patternId,
      role: m.role,
      status: m.status,
      inviteCode: party.inviteCode,
      joiningOpen: party.joiningOpen,
      calledOffAt: party.calledOffAt ? party.calledOffAt.toISOString() : null,
      venue: canSeeVenue ? party.venue : null,
    };

    if (m.role === "host") {
      hosting.push(item);
    } else {
      attending.push(item);
    }
  }

  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  const upcoming = [...hosting, ...attending]
    .filter(
      (p) =>
        p.status !== "rejected" &&
        p.status !== "removed" &&
        !p.calledOffAt &&
        Date.parse(p.startsAt) >= cutoff
    )
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  return { hosting, attending, upcoming };
}

export interface InvitePreview {
  party: {
    id: string;
    name: string;
    startsAt: string;
    note: string;
    themeId: ThemeId;
    patternId: PatternId;
    joiningOpen: boolean;
    calledOffAt: string | null;
  };
  host: {
    name: string;
    image: string | null;
  };
}

/**
 * Public invite preview: intentionally omits `venue` and host email.
 */
export async function getInvitePreview(
  inviteCode: string
): Promise<InvitePreview | null> {
  await ensureIndexes();
  const db = await getDb();

  const party = await db
    .collection<PartyDoc>("parties")
    .findOne({ inviteCode });

  if (!party) return null;

  let hostName = "Host";
  let hostImage: string | null = null;

  if (ObjectId.isValid(party.hostId)) {
    const hostUser = await db
      .collection<{ _id: ObjectId; name?: string; image?: string }>("users")
      .findOne(
        { _id: new ObjectId(party.hostId) },
        { projection: { name: 1, image: 1 } }
      );
    if (hostUser?.name) hostName = hostUser.name;
    if (hostUser?.image) hostImage = hostUser.image;
  }

  return {
    party: {
      id: party._id.toString(),
      name: party.name,
      startsAt: party.startsAt.toISOString(),
      note: party.note,
      themeId: party.themeId,
      patternId: party.patternId,
      joiningOpen: party.joiningOpen,
      calledOffAt: party.calledOffAt ? party.calledOffAt.toISOString() : null,
    },
    host: {
      name: hostName,
      image: hostImage,
    },
  };
}

export async function getMembershipForUser(
  partyId: string,
  userId: string
): Promise<MembershipDoc | null> {
  const db = await getDb();
  return db.collection<MembershipDoc>("memberships").findOne({ partyId, userId });
}

export interface AuthorizedPartyRoom {
  party: {
    id: string;
    hostId: string;
    name: string;
    startsAt: string;
    venue: string;
    note: string;
    themeId: ThemeId;
    patternId: PatternId;
    inviteCode: string;
    joiningOpen: boolean;
    calledOffAt: string | null;
  };
  membership: {
    id: string;
    role: MemberRole;
    status: MemberStatus;
    passToken: string;
    checkedInAt: string | null;
    dishName: string;
    dishCategory: DishCategory;
    dishNote: string;
    cardTitle: string;
    stickers: Array<{ emoji: string; x: number; y: number }>;
  };
}

/**
 * Returns party room data ONLY if the user is the host or an approved guest.
 */
export async function getAuthorizedPartyRoom(
  partyId: string,
  userId: string
): Promise<AuthorizedPartyRoom | null> {
  if (!ObjectId.isValid(partyId)) return null;

  await ensureIndexes();
  const db = await getDb();

  const [party, membership] = await Promise.all([
    db.collection<PartyDoc>("parties").findOne({ _id: new ObjectId(partyId) }),
    db.collection<MembershipDoc>("memberships").findOne({ partyId, userId }),
  ]);

  if (!party || !membership) return null;
  if (membership.role !== "host" && membership.status !== "approved") {
    return null;
  }

  return {
    party: {
      id: party._id.toString(),
      hostId: party.hostId,
      name: party.name,
      startsAt: party.startsAt.toISOString(),
      venue: party.venue,
      note: party.note,
      themeId: party.themeId,
      patternId: party.patternId,
      inviteCode: party.inviteCode,
      joiningOpen: party.joiningOpen,
      calledOffAt: party.calledOffAt ? party.calledOffAt.toISOString() : null,
    },
    membership: {
      id: membership._id.toString(),
      role: membership.role,
      status: membership.status,
      passToken: membership.passToken,
      checkedInAt: membership.checkedInAt
        ? membership.checkedInAt.toISOString()
        : null,
      dishName: membership.dishName,
      dishCategory: membership.dishCategory,
      dishNote: membership.dishNote,
      cardTitle: membership.cardTitle || "",
      stickers: Array.isArray(membership.stickers) ? membership.stickers : [],
    },
  };
}

export interface PartyRoomMemberView {
  id: string;
  name: string;
  image: string | null;
  role: MemberRole;
  dishName: string;
  dishCategory: DishCategory;
  dishNote: string;
  checkedInAt: string | null;
  isMe: boolean;
}

/**
 * Returns approved members + host for the party room.
 * Never returns emails or passTokens.
 */
export async function getPartyRoomMembers(
  partyId: string,
  currentUserId: string
): Promise<PartyRoomMemberView[]> {
  if (!ObjectId.isValid(partyId)) return [];

  const db = await getDb();
  const memberships = await db
    .collection<MembershipDoc>("memberships")
    .find({
      partyId,
      $or: [{ role: "host" }, { status: "approved" }],
    })
    .sort({ role: -1, createdAt: 1 })
    .toArray();

  const userIds = memberships
    .map((m) => m.userId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const users =
    userIds.length > 0
      ? await db
          .collection<{ _id: ObjectId; name?: string; image?: string }>("users")
          .find(
            { _id: { $in: userIds } },
            { projection: { name: 1, image: 1 } }
          )
          .toArray()
      : [];

  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return memberships.map((m) => {
    const user = userMap.get(m.userId);
    return {
      id: m._id.toString(),
      name: user?.name || (m.role === "host" ? "Host" : "Guest"),
      image: user?.image || null,
      role: m.role,
      dishName: m.dishName,
      dishCategory: m.dishCategory,
      dishNote: m.dishNote,
      checkedInAt: m.checkedInAt ? m.checkedInAt.toISOString() : null,
      isMe: m.userId === currentUserId,
    };
  });
}

export interface PhotoDoc {
  _id: ObjectId;
  partyId: string;
  uploaderId: string;
  url: string;
  width: number;
  height: number;
  createdAt: Date;
}

export interface PartyPhotoView {
  id: string;
  src: string;
  downloadSrc: string;
  width: number;
  height: number;
  uploaderName: string;
  canDelete: boolean;
  createdAt: string;
}

/**
 * Returns gallery photos for an authorized party room.
 * Exposes app-gated proxy URLs instead of raw Blob URLs.
 */
export async function getPartyPhotos(
  partyId: string,
  currentUserId: string,
  isHost: boolean
): Promise<PartyPhotoView[]> {
  if (!ObjectId.isValid(partyId)) return [];

  const db = await getDb();
  const photos = await db
    .collection<PhotoDoc>("photos")
    .find({ partyId })
    .sort({ createdAt: -1 })
    .toArray();

  if (photos.length === 0) return [];

  const uploaderIds = Array.from(new Set(photos.map((p) => p.uploaderId)))
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const users =
    uploaderIds.length > 0
      ? await db
          .collection<{ _id: ObjectId; name?: string }>("users")
          .find(
            { _id: { $in: uploaderIds } },
            { projection: { name: 1 } }
          )
          .toArray()
      : [];

  const userMap = new Map(users.map((u) => [u._id.toString(), u.name || "Guest"]));

  return photos.map((p) => {
    const id = p._id.toString();
    return {
      id,
      src: `/api/parties/${partyId}/photos/${id}`,
      downloadSrc: `/api/parties/${partyId}/photos/${id}?download=1`,
      width: p.width,
      height: p.height,
      uploaderName: userMap.get(p.uploaderId) || "Guest",
      canDelete: isHost || p.uploaderId === currentUserId,
      createdAt: p.createdAt.toISOString(),
    };
  });
}

export interface HostMemberView {
  id: string;
  userId: string;
  name: string;
  image: string | null;
  role: MemberRole;
  status: MemberStatus;
  dishName: string;
  dishCategory: DishCategory;
  dishNote: string;
  checkedInAt: string | null;
  createdAt: string;
}

/**
 * Returns host console data ONLY if the signed-in user is the party host.
 * Never returns other guests' emails or passTokens.
 */
export async function getHostConsoleData(
  partyId: string,
  userId: string
): Promise<{
  party: AuthorizedPartyRoom["party"];
  members: HostMemberView[];
} | null> {
  if (!ObjectId.isValid(partyId)) return null;

  await ensureIndexes();
  const db = await getDb();

  const party = await db
    .collection<PartyDoc>("parties")
    .findOne({ _id: new ObjectId(partyId) });

  if (!party || party.hostId !== userId) return null;

  const memberships = await db
    .collection<MembershipDoc>("memberships")
    .find({ partyId })
    .sort({ createdAt: -1 })
    .toArray();

  const userIds = memberships
    .map((m) => m.userId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  const users =
    userIds.length > 0
      ? await db
          .collection<{ _id: ObjectId; name?: string; image?: string }>("users")
          .find(
            { _id: { $in: userIds } },
            { projection: { name: 1, image: 1 } }
          )
          .toArray()
      : [];

  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  const members: HostMemberView[] = memberships.map((m) => {
    const user = userMap.get(m.userId);
    return {
      id: m._id.toString(),
      userId: m.userId,
      name: user?.name || "Guest",
      image: user?.image || null,
      role: m.role,
      status: m.status,
      dishName: m.dishName,
      dishCategory: m.dishCategory,
      dishNote: m.dishNote,
      checkedInAt: m.checkedInAt ? m.checkedInAt.toISOString() : null,
      createdAt: m.createdAt.toISOString(),
    };
  });

  return {
    party: {
      id: party._id.toString(),
      hostId: party.hostId,
      name: party.name,
      startsAt: party.startsAt.toISOString(),
      venue: party.venue,
      note: party.note,
      themeId: party.themeId,
      patternId: party.patternId,
      inviteCode: party.inviteCode,
      joiningOpen: party.joiningOpen,
      calledOffAt: party.calledOffAt ? party.calledOffAt.toISOString() : null,
    },
    members,
  };
}
