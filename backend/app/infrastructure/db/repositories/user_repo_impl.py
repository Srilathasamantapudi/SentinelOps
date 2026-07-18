from typing import Optional
from sqlalchemy.orm import Session
from app.domain.repositories.user_repo import UserRepository
from app.domain.entities.user import User
from app.infrastructure.db.models.user_model import UserModel

class SQLAlchemyUserRepository(UserRepository):
    """SQLAlchemy implementation of the UserRepository interface."""
    
    def __init__(self, db: Session):
        self.db = db
        
    def _to_domain(self, db_user: UserModel) -> User:
        return User(
            id=db_user.id,
            email=db_user.email,
            hashed_password=db_user.hashed_password,
            full_name=db_user.full_name,
            role=db_user.role,
            is_active=db_user.is_active,
            is_superuser=db_user.is_superuser
        )
        
    def get_by_id(self, user_id: int) -> Optional[User]:
        db_user = self.db.query(UserModel).filter(UserModel.id == user_id).first()
        return self._to_domain(db_user) if db_user else None
        
    def get_by_email(self, email: str) -> Optional[User]:
        db_user = self.db.query(UserModel).filter(UserModel.email == email).first()
        return self._to_domain(db_user) if db_user else None
        
    def create(self, user: User) -> User:
        db_user = UserModel(
            email=user.email,
            hashed_password=user.hashed_password,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            is_superuser=user.is_superuser
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return self._to_domain(db_user)
