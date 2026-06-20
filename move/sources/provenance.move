/// ProofMint — on-chain provenance / authenticity notary.
///
/// The idea: a creator uploads a file to Walrus (Sui's decentralized storage),
/// computes its SHA-256 hash in the browser, and registers
/// {hash, walrus_blob_id, title, timestamp} on-chain. They receive a `Proof`
/// object they own and can transfer. Anyone can later check whether a file's
/// hash has been notarized and who registered it first — useful for proving a
/// photo/video/document is original and existed at a point in time (an
/// "anti-deepfake" content-credentials use case).
module proofmint::provenance {
    use std::string::String;
    use sui::table::{Self, Table};
    use sui::event;
    use sui::clock::{Self, Clock};

    // --- Errors ---
    const EAlreadyRegistered: u64 = 0;

    /// Shared, global registry. Tracks every content hash that has been
    /// notarized so the same media cannot be claimed twice.
    public struct Registry has key {
        id: UID,
        /// sha-256 content hash (32 bytes) -> id of the Proof that claimed it
        seen: Table<vector<u8>, ID>,
        total: u64,
    }

    /// An owned, transferable proof-of-authenticity for one piece of media.
    public struct Proof has key, store {
        id: UID,
        creator: address,
        title: String,
        content_hash: vector<u8>,
        walrus_blob_id: String,
        created_at_ms: u64,
    }

    /// Emitted whenever a new piece of media is notarized (lets indexers /
    /// the frontend show a live feed of registrations).
    public struct Notarized has copy, drop {
        proof_id: ID,
        creator: address,
        content_hash: vector<u8>,
        walrus_blob_id: String,
        created_at_ms: u64,
    }

    /// Runs once, automatically, when the package is published: creates the
    /// single shared Registry that everyone uses.
    fun init(ctx: &mut TxContext) {
        transfer::share_object(Registry {
            id: object::new(ctx),
            seen: table::new(ctx),
            total: 0,
        });
    }

    /// Notarize a piece of media. Aborts if this exact content hash was already
    /// registered by anyone. On success the caller is given a `Proof` object.
    public entry fun notarize(
        registry: &mut Registry,
        title: String,
        content_hash: vector<u8>,
        walrus_blob_id: String,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        assert!(!table::contains(&registry.seen, content_hash), EAlreadyRegistered);

        let creator = ctx.sender();
        let now = clock::timestamp_ms(clock);

        let proof = Proof {
            id: object::new(ctx),
            creator,
            title,
            content_hash,
            walrus_blob_id,
            created_at_ms: now,
        };

        let proof_id = object::id(&proof);
        table::add(&mut registry.seen, content_hash, proof_id);
        registry.total = registry.total + 1;

        event::emit(Notarized {
            proof_id,
            creator,
            content_hash,
            walrus_blob_id,
            created_at_ms: now,
        });

        // Give the proof to whoever called this.
        transfer::public_transfer(proof, creator);
    }

    // --- Read-only helpers (free to call) ---

    /// Has this content hash already been notarized?
    public fun is_registered(registry: &Registry, content_hash: vector<u8>): bool {
        table::contains(&registry.seen, content_hash)
    }

    /// Total number of notarized items.
    public fun total(registry: &Registry): u64 {
        registry.total
    }

    // --- Proof field getters ---
    public fun creator(p: &Proof): address { p.creator }
    public fun title(p: &Proof): String { p.title }
    public fun content_hash(p: &Proof): vector<u8> { p.content_hash }
    public fun walrus_blob_id(p: &Proof): String { p.walrus_blob_id }
    public fun created_at_ms(p: &Proof): u64 { p.created_at_ms }
}
