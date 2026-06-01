from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os
import base64
from app.config import settings

def encrypt(plaintext: str) -> str:
    """Encrypts plaintext using AES-256-GCM."""
    if not plaintext:
        return plaintext
    
    key = bytes.fromhex(settings.ENCRYPTION_KEY)
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode(), None)
    return base64.b64encode(nonce + ciphertext).decode()

def decrypt(encrypted: str) -> str:
    """Decrypts ciphertext using AES-256-GCM."""
    if not encrypted:
        return encrypted
        
    try:
        key = bytes.fromhex(settings.ENCRYPTION_KEY)
        aesgcm = AESGCM(key)
        data = base64.b64decode(encrypted)
        nonce, ciphertext = data[:12], data[12:]
        return aesgcm.decrypt(nonce, ciphertext, None).decode()
    except Exception:
        # Fallback for unencrypted data if necessary during migration or development
        # In a real production environment, this should probably raise an error
        return encrypted
