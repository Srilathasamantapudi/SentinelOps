from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from typing import Generator

from app.core.database import get_db
from app.core.exceptions import AuthenticationException, UnauthorizedException
from app.core.security import decode_token
from app.domain.entities.user import User
from app.domain.repositories.user_repo import UserRepository
from app.infrastructure.db.repositories.user_repo_impl import SQLAlchemyUserRepository
from typing import List

# OAuth2 scheme config pointing to our login endpoint
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

def get_user_repository(db: Session = Depends(get_db)) -> UserRepository:
    """Dependency resolver mapping UserRepository interface to its SQLAlchemy implementation."""
    return SQLAlchemyUserRepository(db)

def get_current_user(
    token: str = Depends(oauth2_scheme),
    user_repo: UserRepository = Depends(get_user_repository)
) -> User:
    """Dependency to retrieve the currently authenticated user from a JWT token."""
    payload = decode_token(token)
    if not payload:
        raise AuthenticationException("Invalid or expired authentication token")
    
    user_id_str = payload.get("sub")
    if not user_id_str:
        raise AuthenticationException("Invalid authentication payload")
        
    try:
        user_id = int(user_id_str)
    except ValueError:
        raise AuthenticationException("Invalid user identity in token")
        
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AuthenticationException("User account does not exist")
        
    if not user.is_active:
        raise AuthenticationException("User account is deactivated")
        
    return user

class RequireRole:
    """FastAPI route dependency to validate if current user role matches one of allowed roles."""
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in self.allowed_roles:
            raise UnauthorizedException(
                f"Access denied: Role '{current_user.role}' is not authorized to perform this operation"
            )
        return current_user
