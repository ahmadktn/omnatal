import pytest
from app.utils.encryption import encrypt, decrypt

def test_encryption_decryption_roundtrip():
    original_text = "test-sensitive-data-123"
    encrypted = encrypt(original_text)
    assert encrypted != original_text
    
    decrypted = decrypt(encrypted)
    assert decrypted == original_text

def test_encryption_non_deterministic():
    text = "data"
    # AES-GCM with a random nonce should produce different ciphertexts for the same plaintext
    encrypted1 = encrypt(text)
    encrypted2 = encrypt(text)
    assert encrypted1 != encrypted2
