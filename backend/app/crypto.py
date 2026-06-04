import base64
import os
import secrets

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

_NONCE_BYTES = 12  # 96-bit nonce — GCM recommended size
_TAG_BYTES = 16    # 128-bit authentication tag

# Lazily populated on first use; cleared by setting to None (tests only).
_key_store: dict[int, bytes] | None = None


def _build_key_store() -> dict[int, bytes]:
    """Read all encryption keys from environment variables.

    Convention:
      ENCRYPTION_KEY          — current key (base64-encoded 32 bytes)
      ENCRYPTION_KEY_VERSION  — integer version for ENCRYPTION_KEY (default 1)
      ENCRYPTION_KEY_<n>      — explicit key at version n (for rotation / old-key retention)

    When rotating from v1 to v2:
      1. Set ENCRYPTION_KEY=<new_key_b64>, ENCRYPTION_KEY_VERSION=2
      2. Add ENCRYPTION_KEY_1=<old_key_b64> so old ciphertexts remain decryptable.
    """
    store: dict[int, bytes] = {}
    primary_b64 = os.environ.get("ENCRYPTION_KEY", "")
    if primary_b64:
        ver = int(os.environ.get("ENCRYPTION_KEY_VERSION", "1"))
        store[ver] = base64.b64decode(primary_b64)
    for name, val in os.environ.items():
        if name.startswith("ENCRYPTION_KEY_"):
            suffix = name[len("ENCRYPTION_KEY_"):]
            if suffix.isdigit():
                store[int(suffix)] = base64.b64decode(val)
    return store


def _get_key_store() -> dict[int, bytes]:
    global _key_store
    if _key_store is None:
        _key_store = _build_key_store()
    return _key_store


def encrypt(plaintext: str) -> tuple[bytes, bytes, bytes, int]:
    """Encrypt plaintext with AES-256-GCM.

    Returns (ciphertext, nonce, tag, key_version).
    Each call produces a fresh random nonce, so identical plaintexts yield
    different ciphertexts.
    """
    version = int(os.environ.get("ENCRYPTION_KEY_VERSION", "1"))
    ks = _get_key_store()
    if version not in ks:
        raise KeyError(f"Encryption key version {version} not loaded")
    nonce = secrets.token_bytes(_NONCE_BYTES)
    ct_tag = AESGCM(ks[version]).encrypt(nonce, plaintext.encode("utf-8"), None)
    return ct_tag[:-_TAG_BYTES], nonce, ct_tag[-_TAG_BYTES:], version


def decrypt(ciphertext: bytes, nonce: bytes, tag: bytes, key_version: int) -> str:
    """Decrypt AES-256-GCM ciphertext.

    Raises cryptography.exceptions.InvalidTag if the ciphertext or tag has
    been tampered with.
    """
    ks = _get_key_store()
    if key_version not in ks:
        raise KeyError(f"Encryption key version {key_version} not loaded")
    plaintext_bytes = AESGCM(ks[key_version]).decrypt(nonce, ciphertext + tag, None)
    return plaintext_bytes.decode("utf-8")
