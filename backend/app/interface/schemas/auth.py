from pydantic import BaseModel, ConfigDict, EmailStr, Field
from typing import Optional, Literal

class UserBaseSchema(BaseModel):
    email: EmailStr
    full_name: str
    role: Literal["admin", "engineer"] = "engineer"

class UserCreateSchema(UserBaseSchema):
    password: str = Field(..., min_length=8, description="User password, minimum 8 characters")

class UserResponseSchema(UserBaseSchema):
    id: int
    is_active: bool
    is_superuser: bool
    role: str

    model_config = ConfigDict(from_attributes=True)

class LoginSchema(BaseModel):
    email: EmailStr
    password: str

class TokenSchema(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenDataSchema(BaseModel):
    user_id: Optional[int] = None
