from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from app.domain.entities.user import User
from app.domain.repositories.user_repo import UserRepository
from app.interface.api.dependencies import get_user_repository, get_current_user, RequireRole
from app.interface.schemas.auth import UserCreateSchema, UserResponseSchema, TokenSchema
from app.use_cases.auth.authenticate import AuthenticateUserUseCase, RegisterUserUseCase

router = APIRouter()

@router.post("/register", response_model=UserResponseSchema, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreateSchema,
    user_repo: UserRepository = Depends(get_user_repository)
):
    """Register a new user inside SentinelOps."""
    use_case = RegisterUserUseCase(user_repo)
    user = use_case.execute(
        email=user_in.email,
        password=user_in.password,
        full_name=user_in.full_name,
        role=user_in.role
    )
    return user

@router.post("/login", response_model=TokenSchema)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    user_repo: UserRepository = Depends(get_user_repository)
):
    """Authenticate and return OAuth2 JWT Access Token."""
    use_case = AuthenticateUserUseCase(user_repo)
    token = use_case.execute(email=form_data.username, password=form_data.password)
    return {"access_token": token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponseSchema)
def get_me(current_user: User = Depends(get_current_user)):
    """Retrieve details for currently authenticated user."""
    return current_user

@router.get("/admin-only", response_model=UserResponseSchema)
def get_admin_only_data(
    current_user: User = Depends(RequireRole(allowed_roles=["admin"]))
):
    """Admin-only secure data route example."""
    return current_user

@router.get("/engineer-only", response_model=UserResponseSchema)
def get_engineer_only_data(
    current_user: User = Depends(RequireRole(allowed_roles=["admin", "engineer"]))
):
    """Route accessible by both Engineer and Admin roles."""
    return current_user
