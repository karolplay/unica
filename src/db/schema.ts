import { pgTable, serial, text, integer, boolean, timestamp, jsonb, decimal, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 0. Industries - Marketplace sectors
export const industries = pgTable('industries', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 1. Federations - National football federations
export const federations = pgTable('federations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  country: text('country').notNull(),
  email: text('email').notNull().unique(),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 2. Clubs - Football clubs under federations
export const clubs = pgTable('clubs', {
  id: serial('id').primaryKey(),
  federationId: integer('federation_id').notNull().references(() => federations.id),
  name: text('name').notNull(),
  city: text('city').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 3. Users - System users with roles
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  role: text('role').notNull(),
  federationId: integer('federation_id').references(() => federations.id),
  clubId: integer('club_id').references(() => clubs.id),
  status: text('status').notNull().default('active'),
  dni: text('dni'),
  phone: text('phone'),
  address: text('address'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 4. Inspectors - Certified official inspectors
export const inspectors = pgTable('inspectors', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id),
  federationId: integer('federation_id').notNull().references(() => federations.id),
  certificationNumber: text('certification_number').notNull().unique(),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 5. Inspector Invitations - Inspector invitation system
export const inspectorInvitations = pgTable('inspector_invitations', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  federationId: integer('federation_id').notNull().references(() => federations.id),
  invitedBy: integer('invited_by').notNull().references(() => users.id),
  token: text('token').notNull().unique(),
  status: text('status').notNull().default('pending'),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 6. Players - Players linked to clubs
export const players = pgTable('players', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  clubId: integer('club_id').notNull().references(() => clubs.id),
  name: text('name').notNull(),
  jerseyNumber: integer('jersey_number').notNull(),
  position: text('position').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 7. Matches - Football matches
export const matches = pgTable('matches', {
  id: serial('id').primaryKey(),
  homeClubId: integer('home_club_id').notNull().references(() => clubs.id),
  awayClubId: integer('away_club_id').notNull().references(() => clubs.id),
  federationId: integer('federation_id').notNull().references(() => federations.id),
  matchDate: text('match_date').notNull(),
  venue: text('venue').notNull(),
  competition: text('competition').notNull(),
  status: text('status').notNull().default('scheduled'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 8. Jerseys - Asset registry (Evolution to multi-industry)
export const jerseys = pgTable('jerseys', {
  id: serial('id').primaryKey(),
  industryId: uuid('industry_id').references(() => industries.id),
  clubId: integer('club_id').references(() => clubs.id), // Nullable for non-soccer
  playerId: integer('player_id').references(() => players.id), // Nullable
  matchId: integer('match_id').references(() => matches.id), // Nullable
  ivi: text('ivi').notNull().unique(),
  jerseyNumber: integer('jersey_number'), // Nullable for other industries
  jerseyType: text('jersey_type'), // Nullable
  size: text('size'), // Nullable
  status: text('status').notNull().default('inventory'),
  certificationStatus: text('certification_status').default('none'),
  isCollectionOnly: boolean('is_collection_only').default(false),
  estimatedValue: decimal('estimated_value', { precision: 12, scale: 2 }),
  showEstimatedValue: boolean('show_estimated_value').default(false),
  attributes: jsonb('attributes').default({}),
  imageUrl: text('image_url'),
  mediaImages: jsonb('media_images').default('[]'),
  mediaVideos: jsonb('media_videos').default('[]'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 9. NFC Tags - Physical NFC/RFID chips linked to jerseys/assets
export const nfcTags = pgTable('nfc_tags', {
  id: serial('id').primaryKey(),
  jerseyId: integer('jersey_id').notNull().unique().references(() => jerseys.id),
  uid: text('uid').notNull().unique(),
  tagType: text('tag_type').notNull(),
  attachedAt: text('attached_at').notNull(),
  status: text('status').notNull().default('active'),
  lastCounter: integer('last_counter'),
  lastScannedAt: text('last_scanned_at'),
  scanCount: integer('scan_count').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 10. Jersey History - Complete certification history
export const jerseyHistory = pgTable('jersey_history', {
  id: serial('id').primaryKey(),
  jerseyId: integer('jersey_id').notNull().references(() => jerseys.id),
  matchId: integer('match_id').references(() => matches.id),
  inspectorId: integer('inspector_id').notNull().references(() => inspectors.id),
  certificationType: text('certification_type').notNull(),
  minutesPlayed: integer('minutes_played'),
  evidencePhotos: text('evidence_photos'),
  notes: text('notes'),
  certifiedAt: text('certified_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 11. UNICA Hash Records - Cryptographic hash records
export const unicaHashRecords = pgTable('unica_hash_records', {
  id: serial('id').primaryKey(),
  jerseyId: integer('jersey_id').notNull().references(() => jerseys.id),
  ivi: text('ivi').notNull(),
  uid: text('uid').notNull(),
  historySnapshot: text('history_snapshot').notNull(),
  hashValue: text('hash_value').notNull().unique(),
  hashType: text('hash_type').notNull(),
  verifiedByInspectorId: integer('verified_by_inspector_id').references(() => inspectors.id),
  createdAt: text('created_at').notNull(),
});

// 12. Auctions - Marketplace auctions
export const auctions = pgTable('auctions', {
  id: serial('id').primaryKey(),
  jerseyId: integer('jersey_id').notNull().unique().references(() => jerseys.id),
  sellerId: integer('seller_id').notNull().references(() => users.id),
  startingPrice: text('starting_price').notNull(),
  currentPrice: text('current_price').notNull(),
  reservePrice: text('reserve_price'),
  buyNowPrice: text('buy_now_price'),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  status: text('status').notNull().default('active'),
  winnerId: integer('winner_id').references(() => users.id),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 13. Bids - Auction bids
export const bids = pgTable('bids', {
  id: serial('id').primaryKey(),
  auctionId: integer('auction_id').notNull().references(() => auctions.id),
  bidderId: integer('bidder_id').notNull().references(() => users.id),
  bidAmount: text('bid_amount').notNull(),
  bidTime: text('bid_time').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
});

// 14. Transactions - Purchase transactions
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  auctionId: integer('auction_id').notNull().references(() => auctions.id),
  buyerId: integer('buyer_id').notNull().references(() => users.id),
  sellerId: integer('seller_id').notNull().references(() => users.id),
  amount: text('amount').notNull(),
  paymentMethod: text('payment_method'),
  paymentStatus: text('payment_status').notNull().default('pending'),
  transactionDate: text('transaction_date').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 15. Ownership Ledger - Immutable ownership transfer registry
export const ownershipLedger = pgTable('ownership_ledger', {
  id: serial('id').primaryKey(),
  jerseyId: integer('jersey_id').notNull().references(() => jerseys.id),
  previousOwnerId: integer('previous_owner_id').references(() => users.id),
  newOwnerId: integer('new_owner_id').notNull().references(() => users.id),
  transferType: text('transfer_type').notNull(),
  transactionId: integer('transaction_id').references(() => transactions.id),
  transferDate: text('transfer_date').notNull(),
  verificationHash: text('verification_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

// Add new scan_logs table at the end
export const scanLogs = pgTable('scan_logs', {
  id: serial('id').primaryKey(),
  nfcTagId: integer('nfc_tag_id').notNull().references(() => nfcTags.id),
  device: text('device').notNull(),
  appVersion: text('app_version'),
  scannedAt: text('scanned_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: text('created_at').notNull(),
});


// Auth tables for better-auth
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});
// Relations
export const industriesRelations = relations(industries, ({ many }) => ({
  jerseys: many(jerseys),
}));

export const federationsRelations = relations(federations, ({ many }) => ({
  clubs: many(clubs),
  users: many(users),
  inspectors: many(inspectors),
  matches: many(matches),
}));

export const clubsRelations = relations(clubs, ({ one, many }) => ({
  federation: one(federations, {
    fields: [clubs.federationId],
    references: [federations.id],
  }),
  players: many(players),
  jerseys: many(jerseys),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  federation: one(federations, {
    fields: [users.federationId],
    references: [federations.id],
  }),
  club: one(clubs, {
    fields: [users.clubId],
    references: [clubs.id],
  }),
  auctions: many(auctions),
  bids: many(bids),
}));

export const playersRelations = relations(players, ({ one, many }) => ({
  club: one(clubs, {
    fields: [players.clubId],
    references: [clubs.id],
  }),
  user: one(users, {
    fields: [players.userId],
    references: [users.id],
  }),
  jerseys: many(jerseys),
}));

export const matchesRelations = relations(matches, ({ one, many }) => ({
  homeClub: one(clubs, {
    fields: [matches.homeClubId],
    references: [clubs.id],
  }),
  awayClub: one(clubs, {
    fields: [matches.awayClubId],
    references: [clubs.id],
  }),
  federation: one(federations, {
    fields: [matches.federationId],
    references: [federations.id],
  }),
  jerseys: many(jerseys),
}));

export const jerseysRelations = relations(jerseys, ({ one, many }) => ({
  industry: one(industries, {
    fields: [jerseys.industryId],
    references: [industries.id],
  }),
  club: one(clubs, {
    fields: [jerseys.clubId],
    references: [clubs.id],
  }),
  player: one(players, {
    fields: [jerseys.playerId],
    references: [players.id],
  }),
  match: one(matches, {
    fields: [jerseys.matchId],
    references: [matches.id],
  }),
  auction: one(auctions, {
    fields: [jerseys.id],
    references: [auctions.jerseyId],
  }),
  history: many(jerseyHistory),
  hashes: many(unicaHashRecords),
  nfcTag: one(nfcTags, {
    fields: [jerseys.id],
    references: [nfcTags.jerseyId],
  }),
}));

export const jerseyHistoryRelations = relations(jerseyHistory, ({ one }) => ({
  jersey: one(jerseys, {
    fields: [jerseyHistory.jerseyId],
    references: [jerseys.id],
  }),
}));

export const unicaHashRecordsRelations = relations(unicaHashRecords, ({ one }) => ({
  jersey: one(jerseys, {
    fields: [unicaHashRecords.jerseyId],
    references: [jerseys.id],
  }),
}));

export const nfcTagsRelations = relations(nfcTags, ({ one }) => ({
  jersey: one(jerseys, {
    fields: [nfcTags.jerseyId],
    references: [jerseys.id],
  }),
}));

export const auctionsRelations = relations(auctions, ({ one, many }) => ({
  jersey: one(jerseys, {
    fields: [auctions.jerseyId],
    references: [jerseys.id],
  }),
  seller: one(users, {
    fields: [auctions.sellerId],
    references: [users.id],
  }),
  bids: many(bids),
}));

export const bidsRelations = relations(bids, ({ one }) => ({
  auction: one(auctions, {
    fields: [bids.auctionId],
    references: [auctions.id],
  }),
  bidder: one(users, {
    fields: [bids.bidderId],
    references: [users.id],
  }),
}));
