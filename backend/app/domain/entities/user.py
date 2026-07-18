from dataclasses import dataclass
from typing import Optional

@dataclass
class User:
    email: str
    hashed_password: str
    full_name: str
    id: Optional[int] = None
    role: str = "engineer"
    is_active: bool = True
    is_superuser: bool = False
