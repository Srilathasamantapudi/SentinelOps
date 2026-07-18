class DomainException(Exception):
    """Base class for all domain and business logic exceptions."""
    def __init__(self, message: str):
        self.message = message
        super().__init__(self.message)

class EntityNotFoundException(DomainException):
    """Raised when a requested resource/entity is not found."""
    pass

class EntityAlreadyExistsException(DomainException):
    """Raised when trying to create an entity that already exists."""
    pass

class AuthenticationException(DomainException):
    """Raised when authentication credentials verification fails."""
    pass

class UnauthorizedException(DomainException):
    """Raised when a user is authenticated but not authorized to perform an action."""
    pass

class ValidationException(DomainException):
    """Raised when business validation rules fail."""
    pass
