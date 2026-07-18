from abc import ABC, abstractmethod
from typing import Optional
from app.domain.entities.user import User

class UserRepository(ABC):
    
    @abstractmethod
    def get_by_id(self, user_id: int) -> Optional[User]:
        """Retrieve a user by their ID."""
        pass
        
    @abstractmethod
    def get_by_email(self, email: str) -> Optional[User]:
        """Retrieve a user by their email address."""
        pass
        
    @abstractmethod
    def create(self, user: User) -> User:
        """Create and persist a new user."""
        pass
