# Master key source and the KMS adapter interface

## What is built

- `MasterKeySource` (`packages/api/src/crypto/kms.ts`): an async
  `load()` returning `{ keys }`, a list of 32 byte master keys with
  the current one first. This is the same list `keyringFromKeys` takes.
- `EnvMasterKeySource`: reads `PAYROLL_MASTER_KEY` and
  `PAYROLL_MASTER_KEY_PREVIOUS` (base64, comma separated, newest
  first), using the same parser as `loadConfig`. A test checks that a
  keyring built from it opens, and is opened by, the keyring built
  directly from the same key.
- `keyringFromSource(source, random)`: loads once, builds the keyring.
  On any failure it throws `MasterKeySourceError` with a fixed code
  (`unavailable`, `denied`, `bad-key`, `not-configured`, `unknown`).
  The underlying message is dropped, so no key bytes or provider text
  reach the error. It logs nothing.
- `KmsClient` and `KmsMasterKeySource`: the small interface a provider
  adapter implements (`listWrapped`, `unwrap`), and a source over it.
- `LocalTestKmsAdapter`: TEST ONLY. In-memory; wraps master keys under
  a test key-encryption key with AES-256-GCM, keeps versions, and can
  simulate an outage or denied access. It protects nothing real.

The API start-up path is unchanged. `main.ts` still reads the
environment through `loadConfig`. `keyringFromSource` sits beside it,
unwired.

## What a deployment would write for a real provider

A provider adapter (for example for AWS KMS, GCP KMS, Azure Key Vault
or HashiCorp Vault) is something you would write. It is NOT built or
tested here, and nothing in this repository claims any provider works.
Steps:

1. Implement `KmsClient`. Store each master key version as a blob
   wrapped by the provider's key; `listWrapped` returns them newest
   first and `unwrap` asks the provider to decrypt one.
2. Map every provider failure to a `MasterKeySourceError` code
   (timeout or network: `unavailable`; permission: `denied`). Never
   copy the provider's message into the error.
3. Give the API process the narrowest permission: unwrap only, on that
   one key. Keep wrap rights with the operator who rotates.
4. Add a start-up switch that calls `keyringFromSource` instead of the
   environment path, and refuse to start when it throws.
5. Test the adapter against your own provider in your own environment.

## Key rotation

1. Create a new master key and add it as a new version, so the source
   lists it first and the old one second.
2. Restart the API: it seals new values with the new key and still
   opens old ones.
3. Run the `rotate-master-key` job until it reports `pending: 0`.
4. Retire the old version, then restart again.

With the environment source this is the existing procedure: move the
old key to `PAYROLL_MASTER_KEY_PREVIOUS`, rotate, then remove it.

## What is NOT built

- No real provider adapter, and no test against any provider.
- No wiring into `main.ts`; no configuration switch.
- No key refresh while running: keys load once, at start.
- No caching, retry or back-off policy for a slow provider.
- No audit of key use beyond what a provider itself keeps.
