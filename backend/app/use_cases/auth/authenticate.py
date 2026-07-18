from typing import Optional
from app.domain.repositories.user_repo import UserRepository
from app.domain.entities.user import User
from app.core.exceptions import AuthenticationException, EntityAlreadyExistsException
from app.core.security import verify_password, get_password_hash, create_access_token

class AuthenticateUserUseCase:
    """Business use case to authenticate a user and generate a JWT access token."""
    
    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo
        
    def execute(self, email: str, password: str) -> str:
        user = self.user_repo.get_by_email(email)
        if not user:
            raise AuthenticationException("Incorrect email or password")
            
        if not verify_password(password, user.hashed_password):
            raise AuthenticationException("Incorrect email or password")
            
        if not user.is_active:
            raise AuthenticationException("User account is deactivated")
            
        # Return JWT Token
        return create_access_token(subject=user.id)


class RegisterUserUseCase:
    """Business use case to validate and register a new user in the platform."""
    
    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo
        
    def execute(self, email: str, password: str, full_name: str, role: str = "engineer") -> User:
        # Business rule check
        existing_user = self.user_repo.get_by_email(email)
        if existing_user:
            raise EntityAlreadyExistsException(f"User with email '{email}' is already registered")
            
        hashed_pwd = get_password_hash(password)
        
        new_user = User(
            email=email,
            hashed_password=hashed_pwd,
            full_name=full_name,
            role=role,
            is_active=True,
            is_superuser=False
        )
        
        return self.user_repo.create(new_user)
