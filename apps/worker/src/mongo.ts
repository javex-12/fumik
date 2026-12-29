import { MongoClient, ObjectId, type Db } from 'mongodb';

export interface UserDoc {
  _id?: ObjectId;
  username: string;
  tokenHash: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: Date;
  friends: string[];
  friendRequests: string[];
  stats?: {
    gamesPlayed: number;
    wins: number;
    chessWins: number;
    connect4Wins: number;
    checkersWins: number;
  };
}

let cachedClient: MongoClient | null = null;
let cachedUri: string | null = null;

async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function getDb(uri?: string): Promise<Db | null> {
  if (!uri) return null;
  try {
    if (!cachedClient || cachedUri !== uri) {
      cachedClient = new MongoClient(uri, {
        maxPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
      } as any);
      await cachedClient.connect();
      cachedUri = uri;
    }
    return cachedClient.db();
  } catch (err) {
    console.error('MongoDB connection failed:', err);
    return null;
  }
}

export async function registerOrLoginUser(
  uri: string | undefined,
  rawUsername: string,
  token: string,
  avatar: string
): Promise<{ ok: boolean; userId?: string; username?: string; avatar?: string; error?: string }> {
  const username = rawUsername.trim().toLowerCase().replace(/[^a-z0-9_ -]/g, '').slice(0, 20);
  if (username.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  const tokenHash = await sha256(token);
  const db = await getDb(uri);

  if (!db) {
    return {
      ok: true,
      userId: `local_${tokenHash.slice(0, 12)}`,
      username,
      avatar: avatar || 'Atlas',
    };
  }

  const users = db.collection<UserDoc>('users');

  // 1. Existing device token wins immediately — update avatar/name safely
  const byToken = await users.findOne({ tokenHash });
  if (byToken && byToken._id) {
    await users.updateOne(
      { _id: byToken._id },
      {
        $set: {
          avatar: avatar || byToken.avatar,
          isOnline: true,
          lastSeen: new Date(),
        },
      }
    );
    return {
      ok: true,
      userId: byToken._id.toString(),
      username: byToken.username,
      avatar: avatar || byToken.avatar,
    };
  }

  // 2. Prevent hijacking an existing username from another device token
  const existingName = await users.findOne({ username });
  if (existingName) {
    return { ok: false, error: 'That name is already taken on another device. Pick a different name.' };
  }

  const newUser: UserDoc = {
    username,
    tokenHash,
    avatar: avatar || 'Atlas',
    isOnline: true,
    lastSeen: new Date(),
    friends: [],
    friendRequests: [],
    stats: {
      gamesPlayed: 0,
      wins: 0,
      chessWins: 0,
      connect4Wins: 0,
      checkersWins: 0,
    },
  };

  const result = await users.insertOne(newUser);
  return {
    ok: true,
    userId: result.insertedId.toString(),
    username,
    avatar: newUser.avatar,
  };
}

export async function searchUsersDb(uri: string | undefined, query: string) {
  const clean = query.trim().toLowerCase();
  if (clean.length < 2) return [];
  const db = await getDb(uri);
  if (!db) return [];

  const users = db.collection<UserDoc>('users');
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const docs = await users
    .find({ username: { $regex: escaped, $options: 'i' } })
    .project({ username: 1, avatar: 1 })
    .limit(12)
    .toArray();

  return docs.map((d) => ({
    userId: d._id.toString(),
    name: d.username,
    avatar: d.avatar,
  }));
}

export async function sendFriendRequestDb(uri: string | undefined, fromUserId: string, toUserId: string) {
  const db = await getDb(uri);
  if (!db || fromUserId === toUserId) return false;
  if (!ObjectId.isValid(toUserId) || !ObjectId.isValid(fromUserId)) return false;

  const users = db.collection<UserDoc>('users');
  await users.updateOne(
    { _id: new ObjectId(toUserId) },
    { $addToSet: { friendRequests: fromUserId } }
  );
  return true;
}

export async function acceptFriendDb(uri: string | undefined, myUserId: string, fromUserId: string) {
  const db = await getDb(uri);
  if (!db || !ObjectId.isValid(myUserId) || !ObjectId.isValid(fromUserId)) return false;

  const users = db.collection<UserDoc>('users');
  await users.updateOne(
    { _id: new ObjectId(myUserId) },
    {
      $addToSet: { friends: fromUserId },
      $pull: { friendRequests: fromUserId },
    }
  );
  await users.updateOne(
    { _id: new ObjectId(fromUserId) },
    { $addToSet: { friends: myUserId } }
  );
  return true;
}

export async function getFriendsDb(uri: string | undefined, userId: string) {
  const db = await getDb(uri);
  if (!db || !ObjectId.isValid(userId)) return { friends: [], requests: [] };

  const users = db.collection<UserDoc>('users');
  const me = await users.findOne({ _id: new ObjectId(userId) });
  if (!me) return { friends: [], requests: [] };

  const friendIds = (me.friends || []).filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  const reqIds = (me.friendRequests || []).filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));

  const [friendDocs, reqDocs] = await Promise.all([
    friendIds.length ? users.find({ _id: { $in: friendIds } }).project({ username: 1, avatar: 1 }).toArray() : [],
    reqIds.length ? users.find({ _id: { $in: reqIds } }).project({ username: 1, avatar: 1 }).toArray() : [],
  ]);

  return {
    friends: friendDocs.map((f) => ({ userId: f._id.toString(), name: f.username, avatar: f.avatar })),
    requests: reqDocs.map((r) => ({ userId: r._id.toString(), name: r.username, avatar: r.avatar })),
  };
}

export async function recordMatchResultDb(
  uri: string | undefined,
  gameType: string,
  winnerUserId?: string,
  participantIds: string[] = []
) {
  const db = await getDb(uri);
  if (!db) return;

  const users = db.collection<UserDoc>('users');
  const validParticipants = participantIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));

  if (validParticipants.length) {
    await users.updateMany(
      { _id: { $in: validParticipants } },
      { $inc: { 'stats.gamesPlayed': 1 } }
    );
  }

  if (winnerUserId && ObjectId.isValid(winnerUserId)) {
    const incFields: Record<string, number> = { 'stats.wins': 1 };
    if (gameType === 'chess') incFields['stats.chessWins'] = 1;
    if (gameType === 'connect4') incFields['stats.connect4Wins'] = 1;
    if (gameType === 'checkers') incFields['stats.checkersWins'] = 1;
    await users.updateOne({ _id: new ObjectId(winnerUserId) }, { $inc: incFields });
  }
}

export function getConversationId(userA: string, userB: string): string {
  return [userA, userB].sort().join('__');
}

export async function saveDirectMessageDb(
  uri: string | undefined,
  params: {
    senderId: string;
    recipientId: string;
    senderName: string;
    senderAvatar: string;
    text: string;
    type: 'text' | 'invite';
    inviteMeta?: { roomCode: string; gameId?: string; gameName?: string };
  }
) {
  const conversationId = getConversationId(params.senderId, params.recipientId);
  const createdAt = new Date();
  const doc = {
    conversationId,
    senderId: params.senderId,
    recipientId: params.recipientId,
    senderName: params.senderName,
    senderAvatar: params.senderAvatar,
    text: params.text.slice(0, 600),
    type: params.type,
    inviteMeta: params.inviteMeta,
    createdAt,
  };

  const db = await getDb(uri);
  let id = crypto.randomUUID();
  if (db) {
    try {
      const inserted = await db.collection('messages').insertOne(doc);
      id = inserted.insertedId.toString();
      await db.collection('conversations').updateOne(
        { conversationId },
        {
          $set: {
            conversationId,
            participants: [params.senderId, params.recipientId].sort(),
            lastMessage: params.type === 'invite' ? `🎮 ${params.text}` : doc.text,
            lastMessageAt: createdAt,
          },
        },
        { upsert: true }
      );
    } catch (err) {
      console.error('Failed to persist DM:', err);
    }
  }

  return {
    id,
    conversationId,
    senderId: params.senderId,
    recipientId: params.recipientId,
    senderName: params.senderName,
    senderAvatar: params.senderAvatar,
    text: doc.text,
    type: params.type,
    inviteMeta: params.inviteMeta,
    createdAt: createdAt.toISOString(),
  };
}

export async function getDirectHistoryDb(
  uri: string | undefined,
  userA: string,
  userB: string,
  limit = 50
) {
  const db = await getDb(uri);
  if (!db) return [];
  try {
    const conversationId = getConversationId(userA, userB);
    const docs = await db
      .collection('messages')
      .find({ conversationId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    return docs.reverse().map((d: any) => ({
      id: d._id.toString(),
      conversationId: d.conversationId,
      senderId: d.senderId,
      recipientId: d.recipientId,
      senderName: d.senderName,
      senderAvatar: d.senderAvatar,
      text: d.text,
      type: d.type || 'text',
      inviteMeta: d.inviteMeta,
      createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
    }));
  } catch {
    return [];
  }
}

export async function getConversationsDb(uri: string | undefined, userId: string) {
  const db = await getDb(uri);
  if (!db) return [];
  try {
    const convs = await db
      .collection('conversations')
      .find({ participants: userId })
      .sort({ lastMessageAt: -1 })
      .limit(25)
      .toArray();

    const peerIds = convs
      .map((c: any) => (c.participants as string[]).find((p) => p !== userId))
      .filter((id): id is string => Boolean(id && ObjectId.isValid(id)))
      .map((id) => new ObjectId(id));

    const peerDocs = peerIds.length
      ? await db
          .collection<UserDoc>('users')
          .find({ _id: { $in: peerIds } })
          .project({ username: 1, avatar: 1 })
          .toArray()
      : [];
    const peerMap = new Map(peerDocs.map((p) => [p._id.toString(), p]));

    return convs.map((c: any) => {
      const peerId = (c.participants as string[]).find((p) => p !== userId) || '';
      const peer = peerMap.get(peerId);
      return {
        conversationId: c.conversationId,
        peerId,
        peerName: peer?.username || 'Player',
        peerAvatar: peer?.avatar || 'Atlas',
        lastMessage: c.lastMessage || '',
        lastMessageAt:
          c.lastMessageAt instanceof Date ? c.lastMessageAt.toISOString() : String(c.lastMessageAt),
      };
    });
  } catch {
    return [];
  }
}
