// Fill these in AFTER you publish the Move package (see README, step 4).
// `sui client publish` prints the package id; the init function creates the
// shared Registry — grab its object id from the "Created Objects" list (the
// one whose type ends in ::provenance::Registry).

export const PACKAGE_ID = "0xYOUR_PACKAGE_ID";
export const REGISTRY_ID = "0xYOUR_REGISTRY_OBJECT_ID";

// Sui system Clock — fixed address on every network, do not change.
export const CLOCK_ID = "0x6";

export const NETWORK = "testnet" as const;
